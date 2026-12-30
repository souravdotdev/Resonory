import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MeResponseSchema } from "@resonory/shared/schemas/auth";
import { ListItemsResponseSchema } from "@resonory/shared/schemas/items";
import { Toaster, errorToastTexts, toastTexts, toastsSettleTo } from "@/test/toasts";

// Radix sizes, positions and focuses its menu with browser APIs jsdom does not have.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
Element.prototype.hasPointerCapture ??= () => false;
Element.prototype.scrollIntoView ??= () => {};

// The Session check is the gate's job; here the page only needs the signed-in User and a way to tell the
// gate the API says the Session has ended.
const endSession = vi.fn();
const userOf = (id: string) =>
  MeResponseSchema.parse({
    id,
    displayName: "Sourav Sanjay",
    email: "sourav@example.com",
    avatarUrl: null,
    createdAt: "2026-04-01T00:00:00.000Z",
  });
let signedIn = userOf("7f1c2b9e-1a2b-4c3d-8e9f-0a1b2c3d4e5f");
vi.mock("./session-gate", () => ({ useSession: () => ({ endSession, user: signedIn }) }));

// There is no Chrome Web Store address yet; a test sets one to see the action open it.
let storeUrl: string | null = null;
vi.mock("./extension-link", () => ({
  get CHROME_WEB_STORE_URL() {
    return storeUrl;
  },
}));

// The API client is the boundary. `ApiError` stays real so the page reads the same error codes as the app.
const fetchItems = vi.fn();
vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  fetchItems: () => fetchItems(),
  // Search by meaning has tests of its own (search-by-meaning.test.tsx); here it finds nothing.
  searchItems: () => Promise.resolve({ itemIds: [] }),
}));

const { ApiError } = await import("@/lib/api");
const { LibraryItems } = await import("./library-items");

const empty = ListItemsResponseSchema.parse({ items: [], nextCursor: null });
const list = ListItemsResponseSchema.parse({
  items: [
    {
      id: "0f8fad5b-d9cb-469f-a165-70867728950e",
      type: "article",
      status: "ready",
      sourceUrl: "https://example.com/forgetting",
      title: "Why we forget what we read",
      description: null,
      thumbnailUrl: null,
      failureMessage: null,
      tags: [],
      createdAt: "2026-04-01T00:00:00.000Z",
    },
  ],
  nextCursor: null,
});

/** The page with the app's one Toaster, as the root layout mounts it. */
function renderPage() {
  return render(
    <>
      <LibraryItems />
      <Toaster />
    </>,
  );
}

// An Item as the API sends it, with what a test cares about overridden.
const card = (over: Record<string, unknown>) => ({
  id: crypto.randomUUID(),
  type: "article",
  status: "ready",
  sourceUrl: "https://example.com/a",
  title: "A title",
  description: null,
  thumbnailUrl: null,
  failureMessage: null,
  tags: [],
  createdAt: "2026-03-15T12:00:00.000Z",
  ...over,
});
const show = async (...items: Record<string, unknown>[]) => {
  fetchItems.mockResolvedValue(ListItemsResponseSchema.parse({ items, nextCursor: null }));
  renderPage();
  await screen.findByRole("region", { name: "Items" });
};

describe("LibraryItems", () => {
  beforeEach(() => {
    endSession.mockClear();
    fetchItems.mockReset();
    storeUrl = null;
    signedIn = userOf("7f1c2b9e-1a2b-4c3d-8e9f-0a1b2c3d4e5f");
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("shows the User's Items once they load", async () => {
    fetchItems.mockResolvedValue(list);
    renderPage();

    expect(await screen.findByText("Why we forget what we read")).toBeTruthy();
  });

  it("sends a User whose Session has ended to sign-in instead of showing an error", async () => {
    fetchItems.mockRejectedValue(new ApiError("Not signed in", "unauthorized", 401));
    renderPage();

    await waitFor(() => expect(endSession).toHaveBeenCalled());
    expect(errorToastTexts()).toEqual([]);
  });

  it("shows an error toast, and does not end the Session, for any other failure", async () => {
    fetchItems.mockRejectedValue(new ApiError("Something broke", "internal", 500));
    renderPage();

    await waitFor(() =>
      expect(errorToastTexts()).toEqual([expect.stringMatching(/couldn't load/i)]),
    );
    // Nothing of it is in the page itself, and it is one toast however often the page re-renders.
    expect(screen.queryByRole("alert")).toBeNull();
    expect(document.body.textContent).toContain("couldn't load");
    expect(toastTexts()).toHaveLength(1);
    expect(endSession).not.toHaveBeenCalled();
  });

  it("offers a Try again action on that toast, which loads the Library again and takes the toast away", async () => {
    fetchItems.mockRejectedValueOnce(new ApiError("Something broke", "internal", 500));
    fetchItems.mockResolvedValue(list);
    renderPage();
    await waitFor(() => expect(errorToastTexts()).toHaveLength(1));

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByText("Why we forget what we read")).toBeTruthy();
    await waitFor(() => expect(toastTexts()).toEqual([]));
    expect(fetchItems).toHaveBeenCalledTimes(2);
  });

  it("shows the empty Library when the retry finds no Items", async () => {
    fetchItems.mockRejectedValueOnce(new ApiError("Something broke", "internal", 500));
    fetchItems.mockResolvedValue(empty);
    renderPage();
    await waitFor(() => expect(errorToastTexts()).toHaveLength(1));

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByRole("heading", { name: /nothing saved yet/i })).toBeTruthy();
    await waitFor(() => expect(errorToastTexts()).toEqual([]));
  });

  it("still shows a toast when a retry fails as fast as a local API answers, one at a time", async () => {
    // Each try fails about 20ms after it starts: inside the window in which the last try's toast is removed.
    fetchItems.mockImplementation(
      () =>
        new Promise((_, reject) =>
          setTimeout(() => reject(new ApiError("Something broke", "internal", 500)), 20),
        ),
    );
    renderPage();
    await waitFor(() => expect(errorToastTexts()).toHaveLength(1));

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    await waitFor(() => expect(fetchItems).toHaveBeenCalledTimes(2));

    // The last try's toast goes and the retry's shows, one at a time.
    await toastsSettleTo([/^We couldn't load your Library just now\./]);
  });

  it("raises no error toast for a retry's first look, only if it fails", async () => {
    fetchItems.mockRejectedValueOnce(new ApiError("Something broke", "internal", 500));
    fetchItems.mockReturnValue(new Promise(() => {}));
    renderPage();
    await waitFor(() => expect(errorToastTexts()).toHaveLength(1));

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    // While the retry is in flight the old toast is gone and no new one has been raised.
    await waitFor(() => expect(toastTexts()).toEqual([]));
  });

  describe("the Item cards", () => {
    beforeEach(() => {
      vi.useFakeTimers({ toFake: ["Date"] });
      vi.setSystemTime(new Date("2026-06-10T12:00:00.000Z"));
    });

    it("shows each Item's title, type, source domain without www, description and month", async () => {
      await show(
        card({
          title: "Why we forget",
          description: "Memory and reading.",
          sourceUrl: "https://www.example.com/forgetting",
        }),
      );

      const item = within(screen.getByRole("article"));
      expect(item.getByText("Why we forget")).toBeTruthy();
      expect(item.getByText("Article")).toBeTruthy();
      expect(item.getByText("Memory and reading.")).toBeTruthy();
      expect(item.getByText("March 15 2026")).toBeTruthy();
    });

    it("shows the exact day the Item was saved, with the year, whatever year it is", async () => {
      await show(card({ createdAt: "2024-11-05T12:00:00.000Z" }));

      expect(screen.getByText("November 5 2024")).toBeTruthy();
    });

    it("makes the source domain a link that opens the Source URL in a new tab", async () => {
      await show(card({ title: "T", sourceUrl: "https://www.example.com/forgetting" }));

      const link = within(screen.getByRole("article")).getByRole("link", { name: /example\.com/ });
      expect(link.getAttribute("href")).toBe("https://www.example.com/forgetting");
      expect(link.getAttribute("target")).toBe("_blank");
      expect(link.getAttribute("rel")).toContain("noopener");
    });

    it("lists Items newest first", async () => {
      await show(card({ title: "Newest" }), card({ title: "Middle" }), card({ title: "Oldest" }));

      const titles = screen
        .getAllByRole("article")
        .map((a) => within(a).getByText(/est|iddle/).textContent);
      expect(titles).toEqual(["Newest", "Middle", "Oldest"]);
    });

    it("shows an image for a Thumbnail, and none when there isn't one", async () => {
      await show(
        card({ title: "With", thumbnailUrl: "https://cdn.example.com/t.jpg" }),
        card({ title: "Without" }),
      );

      const [withThumb, without] = screen.getAllByRole("article");
      const img = withThumb!.querySelector("img");
      expect(img?.getAttribute("src")).toBe("https://cdn.example.com/t.jpg");
      expect(img?.getAttribute("alt")).toBe("");
      expect(without!.querySelector("img")).toBeNull();
    });

    it("shows the Source URL when there is no title, and no badge when there is no type yet", async () => {
      await show(
        card({ title: null, type: null, status: "processing", sourceUrl: "https://example.com/p" }),
      );

      const item = within(screen.getByRole("article"));
      expect(item.getByText("https://example.com/p")).toBeTruthy();
      expect(item.queryByText("Article")).toBeNull();
    });

    it("says Processing for a Processing Item and its failure message for a Failed one", async () => {
      await show(
        card({ title: "P", status: "processing", type: null }),
        card({ title: "F", status: "failed", failureMessage: "The page needs a login." }),
        card({ title: "G", status: "failed" }),
      );

      const [p, f, g] = screen.getAllByRole("article").map((a) => within(a));
      expect(p!.getByText("Processing")).toBeTruthy();
      expect(p!.queryByText(/\d{4}$/)).toBeNull();
      expect(f!.getByText("The page needs a login.")).toBeTruthy();
      expect(g!.getByText("Couldn't save this page")).toBeTruthy();
    });

    it("shows at most three Tags and +N for the rest", async () => {
      const tag = (name: string) => ({ id: name, name, source: "user" });
      await show(card({ tags: ["a", "b", "c", "d", "e"].map(tag) }));

      const item = within(screen.getByRole("article"));
      expect(item.getByText("a")).toBeTruthy();
      expect(item.getByText("c")).toBeTruthy();
      expect(item.queryByText("d")).toBeNull();
      expect(item.getByText("+2")).toBeTruthy();
    });

    it("renders with no ResizeObserver, as one column", async () => {
      vi.stubGlobal("ResizeObserver", undefined);
      await show(card({ title: "Still here" }));

      expect(screen.getByText("Still here")).toBeTruthy();
    });

    it("rises the cards in, which reduced motion removes in the base styles", async () => {
      await show(card({ title: "One" }));

      expect(screen.getByRole("article").className).toContain("lg-rise");
    });
  });

  describe("deleting an Item", () => {
    const moreActions = (title: string) =>
      screen.getByRole("button", { name: `More actions for ${title}` });

    /** Opens the card's menu and chooses "Delete Item…". */
    async function chooseDelete(title: string) {
      const person = userEvent.setup();
      await person.click(moreActions(title));
      await person.click(await screen.findByRole("menuitem", { name: "Delete Item…" }));
      return { person, dialog: await screen.findByRole("alertdialog") };
    }

    it("puts a visible 'More actions' button on every card, whatever the Item's status", async () => {
      await show(
        card({ title: "Ready one", status: "ready" }),
        card({ title: "Processing one", status: "processing" }),
        card({ title: "Failed one", status: "failed", failureMessage: "No luck" }),
      );

      for (const title of ["Ready one", "Processing one", "Failed one"]) {
        expect(moreActions(title)).toBeTruthy();
      }
    });

    it("names the button by the Source URL when the Item has no title or an empty one", async () => {
      await show(
        card({ title: null, sourceUrl: "https://example.com/none" }),
        card({ title: "", sourceUrl: "https://example.com/empty" }),
      );

      expect(moreActions("https://example.com/none")).toBeTruthy();
      expect(moreActions("https://example.com/empty")).toBeTruthy();
    });

    it("opens a menu whose Delete Item… entry asks to confirm, saying what goes and that it can't be undone", async () => {
      await show(card({ title: "Doomed" }));

      const { dialog } = await chooseDelete("Doomed");

      expect(within(dialog).getByText("Delete this Item?")).toBeTruthy();
      expect(
        within(dialog).getByText(
          "This Item, its Thumbnail and its Tags go for good. This can’t be undone.",
        ),
      ).toBeTruthy();
      expect(within(dialog).getByRole("button", { name: "Delete Item" })).toBeTruthy();
      expect(screen.queryByRole("menu")).toBeNull();
    });

    it("cancels with Cancel, leaving the Item and returning focus to the card's button", async () => {
      await show(card({ title: "Kept" }));
      const { person, dialog } = await chooseDelete("Kept");

      await person.click(within(dialog).getByRole("button", { name: "Cancel" }));

      expect(screen.queryByRole("alertdialog")).toBeNull();
      expect(screen.getByText("Kept")).toBeTruthy();
      expect(document.activeElement).toBe(moreActions("Kept"));
    });

    it("cancels with Escape, leaving the Item and returning focus to the card's button", async () => {
      await show(card({ title: "Kept" }));
      const { person } = await chooseDelete("Kept");

      await person.keyboard("{Escape}");

      expect(screen.queryByRole("alertdialog")).toBeNull();
      expect(screen.getByText("Kept")).toBeTruthy();
      expect(document.activeElement).toBe(moreActions("Kept"));
    });

    describe("confirming", () => {
      // The HTTP boundary: the delete leaves through `fetch`, which each test answers.
      const fetchMock = vi.fn<typeof fetch>();
      beforeEach(() => {
        fetchMock.mockReset();
        vi.stubGlobal("fetch", fetchMock);
      });

      const confirmButton = (dialog: HTMLElement) =>
        within(dialog).getByRole("button", { name: /^Delete Item$|^Deleting…$/ });

      it("sends DELETE /items/:id with the Session cookie, no Content-Type and no body, busy while it runs", async () => {
        let answer: (res: Response) => void = () => {};
        fetchMock.mockReturnValue(new Promise((resolve) => (answer = resolve)));
        const doomed = card({ title: "Doomed" });
        await show(doomed);
        const { person, dialog } = await chooseDelete("Doomed");

        await person.click(confirmButton(dialog));

        const busy = await within(dialog).findByRole("button", { name: "Deleting…" });
        expect(busy.hasAttribute("disabled")).toBe(true);
        const [url, init] = fetchMock.mock.calls[0]!;
        expect(new URL(String(url)).pathname).toBe(`/items/${String(doomed.id)}`);
        expect(init?.method).toBe("DELETE");
        expect(init?.credentials).toBe("include");
        expect(new Headers(init?.headers).has("content-type")).toBe(false);
        expect(init?.body).toBeUndefined();

        await person.click(busy);
        await person.keyboard("{Enter}");
        expect(fetchMock).toHaveBeenCalledTimes(1);

        await act(async () => answer(new Response(null, { status: 204 })));
      });

      it("ignores Escape and Cancel while the delete runs, keeping the dialog", async () => {
        let answer: (res: Response) => void = () => {};
        fetchMock.mockReturnValue(new Promise((resolve) => (answer = resolve)));
        await show(card({ title: "Doomed" }));
        const { person, dialog } = await chooseDelete("Doomed");
        await person.click(confirmButton(dialog));
        await within(dialog).findByRole("button", { name: "Deleting…" });

        await person.keyboard("{Escape}");
        await person.click(within(dialog).getByRole("button", { name: "Cancel" }));

        expect(screen.getByRole("alertdialog")).toBeTruthy();
        expect(screen.getByText("Doomed")).toBeTruthy();

        await act(async () => answer(new Response(null, { status: 204 })));
        await waitFor(() => expect(screen.queryByText("Doomed")).toBeNull());
      });

      it("sends one request for two confirm clicks made before the page redraws", async () => {
        let answer: (res: Response) => void = () => {};
        fetchMock.mockReturnValue(new Promise((resolve) => (answer = resolve)));
        await show(card({ title: "Doomed" }));
        const { dialog } = await chooseDelete("Doomed");
        const button = confirmButton(dialog);

        // One act: React redraws (and disables the button) only after both clicks.
        act(() => {
          button.click();
          button.click();
        });

        expect(fetchMock).toHaveBeenCalledTimes(1);
        await act(async () => answer(new Response(null, { status: 204 })));
      });

      it("takes the card away on 204 without a reload, the others keeping their order", async () => {
        fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
        await show(card({ title: "First" }), card({ title: "Second" }), card({ title: "Third" }));
        const { person, dialog } = await chooseDelete("Second");

        await person.click(confirmButton(dialog));

        await waitFor(() => expect(screen.queryByText("Second")).toBeNull());
        expect(screen.queryByRole("alertdialog")).toBeNull();
        const titles = screen
          .getAllByRole("article")
          .map((a) => within(a).getByText(/First|Third/).textContent);
        expect(titles).toEqual(["First", "Third"]);
        expect(fetchItems).toHaveBeenCalledTimes(1);
      });

      it("shows the empty Library when the last Item is deleted", async () => {
        fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
        await show(card({ title: "Only one" }));
        const { person, dialog } = await chooseDelete("Only one");

        await person.click(confirmButton(dialog));

        expect((await screen.findByRole("heading", { level: 1 })).textContent).toBe(
          "Nothing here.",
        );
        expect(screen.queryByRole("article")).toBeNull();
      });

      it("moves focus to the next card's button when a card goes, so a keyboard User keeps their place", async () => {
        fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
        await show(card({ title: "First" }), card({ title: "Second" }), card({ title: "Third" }));
        const { person, dialog } = await chooseDelete("Second");

        await person.click(confirmButton(dialog));

        await waitFor(() => expect(screen.queryByText("Second")).toBeNull());
        expect(document.activeElement).toBe(moreActions("Third"));
      });

      it("moves focus to the previous card's button when the last card goes", async () => {
        fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
        await show(card({ title: "First" }), card({ title: "Second" }));
        const { person, dialog } = await chooseDelete("Second");

        await person.click(confirmButton(dialog));

        await waitFor(() => expect(screen.queryByText("Second")).toBeNull());
        expect(document.activeElement).toBe(moreActions("First"));
      });

      it("moves focus to the empty Library's heading when the only Item goes", async () => {
        fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
        await show(card({ title: "Only one" }));
        const { person, dialog } = await chooseDelete("Only one");

        await person.click(confirmButton(dialog));

        const heading = await screen.findByRole("heading", { level: 1 });
        expect(document.activeElement).toBe(heading);
      });

      it("moves focus the same way when the Item was already gone (404)", async () => {
        fetchMock.mockResolvedValue(new Response(null, { status: 404 }));
        await show(card({ title: "First" }), card({ title: "Gone" }));
        const { person, dialog } = await chooseDelete("Gone");

        await person.click(confirmButton(dialog));

        await waitFor(() => expect(screen.queryByText("Gone")).toBeNull());
        expect(document.activeElement).toBe(moreActions("First"));
      });

      // jsdom has no layout, so the grid is one column; a test that needs the masonry's columns gives the grid a
      // width (600px fits two columns). Cards of one shape alternate: A and C in the first column, B and D in the second.
      const inTwoColumns = () =>
        vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue({
          width: 600,
          height: 0,
          x: 0,
          y: 0,
          top: 0,
          left: 0,
          right: 600,
          bottom: 0,
          toJSON: () => ({}),
        });

      it("moves focus to the next card in Library order, not the next one in the page, when the Library has columns", async () => {
        inTwoColumns();
        fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
        await show(
          card({ title: "Aaaa" }),
          card({ title: "Bbbb" }),
          card({ title: "Cccc" }),
          card({ title: "Dddd" }),
        );
        // In the page the first column holds Aaaa then Cccc, so a walk through the page's buttons would pick Cccc.
        const { person, dialog } = await chooseDelete("Aaaa");

        await person.click(confirmButton(dialog));

        await waitFor(() => expect(screen.queryByText("Aaaa")).toBeNull());
        expect(document.activeElement).toBe(moreActions("Bbbb"));
      });

      it("does not replay the rise on the cards that stay when a delete re-deals the columns", async () => {
        inTwoColumns();
        fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
        await show(
          card({ title: "Aaaa" }),
          card({ title: "Bbbb" }),
          card({ title: "Cccc" }),
          card({ title: "Dddd" }),
        );
        expect(screen.getAllByRole("article")[0]!.className).toContain("lg-rise");
        const { person, dialog } = await chooseDelete("Aaaa");

        await person.click(confirmButton(dialog));

        await waitFor(() => expect(screen.queryByText("Aaaa")).toBeNull());
        // Bbbb, Cccc and Dddd are dealt again, some into another column, which remounts them: they must not rise again.
        for (const article of screen.getAllByRole("article")) {
          expect(article.className).not.toContain("lg-rise");
        }
      });

      it("keeps a card's error toast when a delete elsewhere re-deals the columns under it", async () => {
        inTwoColumns();
        fetchMock.mockResolvedValueOnce(envelope(500, "internal", "Something broke on our side"));
        await show(
          card({ title: "Aaaa" }),
          card({ title: "Bbbb" }),
          card({ title: "Cccc" }),
          card({ title: "Dddd" }),
        );
        // Cccc is in the first column now; once Aaaa goes it is dealt into the second.
        const stuck = await chooseDelete("Cccc");
        await stuck.person.click(confirmButton(stuck.dialog));
        await toastsSettleTo(["Something broke on our side"]);
        await stuck.person.click(within(stuck.dialog).getByRole("button", { name: "Cancel" }));

        fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));
        const fine = await chooseDelete("Aaaa");
        await fine.person.click(confirmButton(fine.dialog));

        await waitFor(() => expect(screen.queryByText("Aaaa")).toBeNull());
        await toastsSettleTo(["Something broke on our side"]);
        expect(screen.getByText("Cccc")).toBeTruthy();
      });

      it("still takes a card's error toast away when a search hides the card after a delete elsewhere re-dealt it", async () => {
        inTwoColumns();
        fetchMock.mockResolvedValueOnce(envelope(500, "internal", "Something broke on our side"));
        await show(
          card({ title: "Aaaa" }),
          card({ title: "Bbbb" }),
          card({ title: "Cccc" }),
          card({ title: "Dddd" }),
        );
        const stuck = await chooseDelete("Cccc");
        await stuck.person.click(confirmButton(stuck.dialog));
        await toastsSettleTo(["Something broke on our side"]);
        await stuck.person.click(within(stuck.dialog).getByRole("button", { name: "Cancel" }));
        // Cccc is remounted when Aaaa goes and the columns are dealt again.
        fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));
        const fine = await chooseDelete("Aaaa");
        await fine.person.click(confirmButton(fine.dialog));
        await waitFor(() => expect(screen.queryByText("Aaaa")).toBeNull());

        await userEvent.type(
          screen.getByRole("searchbox", { name: "Search your Library" }),
          "Bbbb",
        );

        await waitFor(() => expect(screen.queryByText("Cccc")).toBeNull());
        await toastsSettleTo([]);
      });

      it("takes a card's error toast away when the card leaves the screen another way, such as a search that hides it", async () => {
        fetchMock.mockResolvedValueOnce(envelope(500, "internal", "Something broke on our side"));
        await show(card({ title: "Stuck" }), card({ title: "Other" }));
        const stuck = await chooseDelete("Stuck");
        await stuck.person.click(confirmButton(stuck.dialog));
        await toastsSettleTo(["Something broke on our side"]);
        await stuck.person.click(within(stuck.dialog).getByRole("button", { name: "Cancel" }));

        await userEvent.type(
          screen.getByRole("searchbox", { name: "Search your Library" }),
          "Other",
        );

        await waitFor(() => expect(screen.queryByText("Stuck")).toBeNull());
        await toastsSettleTo([]);
      });

      it("deletes an Item that failed to save the same way", async () => {
        fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
        await show(
          card({ title: "Broken", status: "failed", failureMessage: "No luck" }),
          card({ title: "Fine" }),
        );
        const { person, dialog } = await chooseDelete("Broken");

        await person.click(confirmButton(dialog));

        await waitFor(() => expect(screen.queryByText("Broken")).toBeNull());
        expect(screen.getByText("Fine")).toBeTruthy();
      });

      const envelope = (status: number, code: string, message: string) =>
        new Response(JSON.stringify({ error: { code, message } }), {
          status,
          headers: { "Content-Type": "application/json" },
        });

      it("takes the card away quietly, with no message, when the Item is already gone (404)", async () => {
        fetchMock.mockResolvedValue(envelope(404, "not_found", "Item not found"));
        await show(card({ title: "Gone" }), card({ title: "Other" }));
        const { person, dialog } = await chooseDelete("Gone");

        await person.click(confirmButton(dialog));

        await waitFor(() => expect(screen.queryByText("Gone")).toBeNull());
        expect(screen.queryByRole("alertdialog")).toBeNull();
        expect(screen.getByText("Other")).toBeTruthy();
        expect(toastTexts()).toEqual([]);
        expect(endSession).not.toHaveBeenCalled();
      });

      it("takes the card away quietly on any 404, even with no error envelope", async () => {
        fetchMock.mockResolvedValue(new Response("<html>not here</html>", { status: 404 }));
        await show(card({ title: "Gone" }), card({ title: "Other" }));
        const { person, dialog } = await chooseDelete("Gone");

        await person.click(confirmButton(dialog));

        await waitFor(() => expect(screen.queryByText("Gone")).toBeNull());
        expect(screen.getByText("Other")).toBeTruthy();
        expect(toastTexts()).toEqual([]);
      });

      it("shows the error's message in a toast and keeps the card and the dialog, ready to retry, for any other failure", async () => {
        fetchMock.mockResolvedValueOnce(envelope(500, "internal", "Something broke on our side"));
        await show(card({ title: "Stays" }));
        const { person, dialog } = await chooseDelete("Stays");

        await person.click(confirmButton(dialog));

        await toastsSettleTo(["Something broke on our side"]);
        expect(errorToastTexts()).toEqual(["Something broke on our side"]);
        expect(confirmButton(dialog).hasAttribute("disabled")).toBe(false);
        expect(confirmButton(dialog).textContent).toBe("Delete Item");
        expect(screen.getByRole("alertdialog")).toBeTruthy();
        expect(screen.getByText("Stays")).toBeTruthy();
        expect(endSession).not.toHaveBeenCalled();

        // The retry works: the old toast goes with the new try, and the card leaves.
        fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));
        await person.click(confirmButton(dialog));

        await waitFor(() => expect(screen.queryByText("Stays")).toBeNull());
        await toastsSettleTo([]);
      });

      it("keeps one card's error toast when another card's delete works", async () => {
        fetchMock.mockResolvedValueOnce(envelope(500, "internal", "Something broke on our side"));
        await show(card({ title: "Stuck" }), card({ title: "Fine" }));
        const stuck = await chooseDelete("Stuck");
        await stuck.person.click(confirmButton(stuck.dialog));
        await toastsSettleTo(["Something broke on our side"]);
        await stuck.person.click(within(stuck.dialog).getByRole("button", { name: "Cancel" }));

        fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));
        const fine = await chooseDelete("Fine");
        await fine.person.click(confirmButton(fine.dialog));

        await waitFor(() => expect(screen.queryByText("Fine")).toBeNull());
        await toastsSettleTo(["Something broke on our side"]);
        expect(screen.getByText("Stuck")).toBeTruthy();
      });

      it("shows a message of our own when the failure has no error envelope", async () => {
        fetchMock.mockResolvedValue(new Response("<html>bad gateway</html>", { status: 502 }));
        await show(card({ title: "Stays" }));
        const { person, dialog } = await chooseDelete("Stays");

        await person.click(confirmButton(dialog));

        await toastsSettleTo([
          "We couldn't delete this Item just now. It is still in your Library. Check your connection and try again.",
        ]);
        expect(screen.getByText("Stays")).toBeTruthy();
      });

      it("shows a toast and keeps the card when the request itself fails", async () => {
        fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
        await show(card({ title: "Stays" }));
        const { person, dialog } = await chooseDelete("Stays");

        await person.click(confirmButton(dialog));

        await waitFor(() => expect(errorToastTexts()).toHaveLength(1));
        expect(screen.getByText("Stays")).toBeTruthy();
        expect(screen.getByRole("alertdialog")).toBeTruthy();
      });

      it("signs the User out, with no toast, when the Session has ended (401)", async () => {
        fetchMock.mockResolvedValue(envelope(401, "unauthorized", "Not signed in"));
        await show(card({ title: "Stays" }));
        const { person, dialog } = await chooseDelete("Stays");

        await person.click(confirmButton(dialog));

        await waitFor(() => expect(endSession).toHaveBeenCalledTimes(1));
        expect(toastTexts()).toEqual([]);
        expect(screen.getByText("Stays")).toBeTruthy();
      });
    });
  });

  describe("searching the Library", () => {
    const tag = (name: string) => ({ id: name, name, source: "user" });
    const search = (text: string) =>
      userEvent.type(screen.getByRole("searchbox", { name: "Search your Library" }), text);
    const titles = () =>
      screen.queryAllByRole("article").map((a) => within(a).getByRole("heading").textContent);

    const forgetting = card({
      title: "Why we forget what we read",
      description: "Memory and spaced repetition.",
      sourceUrl: "https://blog.example.com/forgetting",
      tags: [tag("memory")],
    });
    const models = card({
      title: "Neural networks, explained",
      sourceUrl: "https://ml.example.org/nets",
      tags: [tag("machine-learning")],
    });
    const bread = card({ title: "Sourdough basics", sourceUrl: "https://bread.example.net/start" });

    it("narrows the Items as the User types, by title, description, Source URL and Tag", async () => {
      await show(forgetting, models, bread);
      expect(titles()).toHaveLength(3);

      await search("sourdough");
      expect(titles()).toEqual(["Sourdough basics"]);

      await userEvent.clear(screen.getByRole("searchbox"));
      await search("repetition");
      expect(titles()).toEqual(["Why we forget what we read"]);

      await userEvent.clear(screen.getByRole("searchbox"));
      await search("ml.example.org");
      expect(titles()).toEqual(["Neural networks, explained"]);

      await userEvent.clear(screen.getByRole("searchbox"));
      await search("memory");
      expect(titles()).toEqual(["Why we forget what we read"]);
    });

    it("needs every word to match, in any case", async () => {
      await show(forgetting, models, bread);

      await search("WHY memory");
      expect(titles()).toEqual(["Why we forget what we read"]);

      await userEvent.clear(screen.getByRole("searchbox"));
      await search("why sourdough");
      expect(titles()).toEqual([]);
    });

    it("finds a hyphenated Tag by the words in it, and by its whole name", async () => {
      await show(forgetting, models, bread);

      await search("machine learning");
      expect(titles()).toEqual(["Neural networks, explained"]);

      await userEvent.clear(screen.getByRole("searchbox"));
      await search("machine-learning");
      expect(titles()).toEqual(["Neural networks, explained"]);
    });

    it("shows every Item for an empty or all-space query", async () => {
      await show(forgetting, models, bread);

      await search("   ");
      expect(titles()).toHaveLength(3);
    });

    describe("the heading and the no-match state", () => {
      it("names the search and counts the matches, announcing the count politely", async () => {
        await show(forgetting, models, bread);
        expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("All Items");

        await search("example");
        const heading = screen.getByRole("heading", { level: 1 });
        expect(heading.textContent).toBe("Results for “example”");
        const count = screen.getByRole("status");
        expect(count.textContent).toBe("3 Items");
        expect(count.getAttribute("aria-live")).toBe("polite");

        await userEvent.type(screen.getByRole("searchbox"), " memory");
        expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
          "Results for “example memory”",
        );
        expect(screen.getByRole("status").textContent).toBe("1 Item");
      });

      it("restores the Library with Clear search", async () => {
        await show(forgetting, bread);
        await search("memory");

        await userEvent.click(screen.getByRole("button", { name: "Clear search" }));

        expect(titles()).toHaveLength(2);
        expect((screen.getByRole("searchbox") as HTMLInputElement).value).toBe("");
        expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("All Items");
      });

      it("says Nothing here when no Item matches, with a working Clear search", async () => {
        await show(forgetting, bread);
        await search("zebra");

        expect(await screen.findByRole("heading", { name: "Nothing here." })).toBeTruthy();
        expect(screen.getByText("No Items match “zebra”.")).toBeTruthy();
        expect(screen.queryByRole("article")).toBeNull();
        // The search stays, so the User can keep typing.
        expect(screen.getByRole("searchbox")).toBeTruthy();

        await userEvent.click(screen.getByRole("button", { name: "Clear search" }));

        expect(titles()).toHaveLength(2);
        expect(screen.queryByText("Nothing here.")).toBeNull();
      });
    });

    describe("when nothing matches", () => {
      it("announces 0 Items in the status region that was already there", async () => {
        await show(forgetting, bread);
        const status = screen.getByRole("status");

        await search("zebra");

        await waitFor(() => expect(status.textContent).toBe("0 Items"));
        expect(screen.getByRole("status")).toBe(status);
      });

      it("keeps the Tags button reachable, with one Clear search on screen", async () => {
        await show(forgetting, bread);
        await search("zebra");

        await screen.findByRole("heading", { name: "Nothing here." });

        await userEvent.click(screen.getByRole("button", { name: "Tags" }));

        expect(screen.getByRole("group", { name: "Tags" })).toBeTruthy();
        expect(screen.getAllByRole("button", { name: "Clear search" })).toHaveLength(1);
      });
    });

    describe("from the keyboard and the field's own controls", () => {
      const field = () => screen.getByRole("searchbox", { name: "Search your Library" });

      it("focuses the field when / is pressed outside a field", async () => {
        await show(forgetting, bread);
        expect(document.activeElement).not.toBe(field());

        await userEvent.keyboard("/");

        expect(document.activeElement).toBe(field());
        // The key press focuses the field; it doesn't type a slash into it.
        expect((field() as HTMLInputElement).value).toBe("");
      });

      it("leaves / alone while a dialog is open over the Library", async () => {
        await show(bread);
        const person = userEvent.setup();
        await person.click(
          screen.getByRole("button", { name: "More actions for Sourdough basics" }),
        );
        await person.click(await screen.findByRole("menuitem", { name: "Delete Item…" }));
        const dialog = await screen.findByRole("alertdialog");

        await person.keyboard("/");

        expect(dialog.contains(document.activeElement)).toBe(true);
      });

      it("leaves / alone inside a field, and with a modifier held", async () => {
        await show(forgetting, bread);

        await userEvent.keyboard("{Control>}/{/Control}");
        expect(document.activeElement).not.toBe(field());

        await userEvent.type(field(), "a/b");
        expect((field() as HTMLInputElement).value).toBe("a/b");
      });

      it("clears a non-empty query on Escape, then leaves the field on the next", async () => {
        await show(forgetting, bread);
        await search("memory");
        expect(titles()).toHaveLength(1);

        await userEvent.keyboard("{Escape}");
        expect((field() as HTMLInputElement).value).toBe("");
        expect(titles()).toHaveLength(2);
        expect(document.activeElement).toBe(field());

        await userEvent.keyboard("{Escape}");
        expect(document.activeElement).not.toBe(field());
      });

      it("clears the query with the × button, which only shows once there is text", async () => {
        await show(forgetting, bread);
        expect(screen.queryByRole("button", { name: "Clear search field" })).toBeNull();

        await search("memory");
        await userEvent.click(screen.getByRole("button", { name: "Clear search field" }));

        expect((field() as HTMLInputElement).value).toBe("");
        expect(titles()).toHaveLength(2);
        expect(document.activeElement).toBe(field());
        expect(screen.queryByRole("button", { name: "Clear search field" })).toBeNull();
      });

      it("hints at the / shortcut while the field is empty and not focused", async () => {
        await show(forgetting, bread);
        expect(screen.getByText("/")).toBeTruthy();

        await userEvent.click(field());
        expect(screen.queryByText("/")).toBeNull();

        await userEvent.tab();
        expect(screen.getByText("/")).toBeTruthy();

        await userEvent.click(field());
        await userEvent.keyboard("a");
        await userEvent.tab();
        expect(screen.queryByText("/")).toBeNull();
      });
    });

    it("is not offered on the empty Library", async () => {
      fetchItems.mockResolvedValue(empty);
      renderPage();
      await screen.findByRole("heading", { name: /nothing saved yet/i });

      expect(screen.queryByRole("searchbox")).toBeNull();
    });
  });

  describe("filtering by Tag", () => {
    const tag = (name: string) => ({ id: name, name, source: "user" });
    const titles = () =>
      screen.queryAllByRole("article").map((a) => within(a).getByRole("heading").textContent);
    const rail = () => screen.getByRole("complementary", { name: "Tags" });
    const row = (name: RegExp | string) => within(rail()).getByRole("button", { name });
    const rows = () =>
      within(rail())
        .getAllByRole("button")
        .map((b) => b.textContent);
    const search = (text: string) =>
      userEvent.type(screen.getByRole("searchbox", { name: "Search your Library" }), text);

    const a = card({
      sourceUrl: "https://x.test/1",
      title: "Alpha",
      tags: [tag("memory"), tag("reading")],
    });
    const b = card({
      sourceUrl: "https://x.test/2",
      title: "Beta",
      tags: [tag("reading"), tag("design")],
    });
    const c = card({
      sourceUrl: "https://x.test/3",
      title: "Gamma",
      tags: [tag("reading"), tag("memory")],
    });
    const d = card({ sourceUrl: "https://x.test/4", title: "Delta", tags: [] });
    const e = card({
      sourceUrl: "https://x.test/5",
      title: "Epsilon",
      tags: [tag("design")],
      description: "needle",
    });

    it("lists All Items, Untagged and the Tags with counts, most used first then by name", async () => {
      await show(a, b, c, d, e);

      expect(rows()).toEqual(["All Items5", "Untagged1", "reading3", "design2", "memory2"]);
    });

    it("shows only a Tag's Items and names it in the heading, until Show all", async () => {
      await show(a, b, c, d, e);
      expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("All Items");
      expect(screen.queryByRole("button", { name: "Show all" })).toBeNull();

      await userEvent.click(row(/^design/));

      expect(titles()).toEqual(["Beta", "Epsilon"]);
      expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("design");
      expect(screen.getByRole("status").textContent).toBe("2 Items");
      expect(row(/^design/).getAttribute("aria-current")).toBe("true");

      await userEvent.click(screen.getByRole("button", { name: "Show all" }));

      expect(titles()).toHaveLength(5);
      expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("All Items");
    });

    it("keeps a Tag selected when it is chosen again (no toggle)", async () => {
      await show(a, b, c, d, e);
      await userEvent.click(row(/^design/));
      await userEvent.click(row(/^design/));

      expect(titles()).toEqual(["Beta", "Epsilon"]);
    });

    it("shows only Items with no Tags for Untagged", async () => {
      await show(a, b, c, d, e);

      await userEvent.click(row(/^Untagged/));

      expect(titles()).toEqual(["Delta"]);
      expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Untagged");
      expect(screen.getByRole("status").textContent).toBe("1 Item");
    });

    it("combines with the search: counts and Tags follow it, and the heading says in <Tag>", async () => {
      await show(a, b, c, d, e);

      await search("a");
      // Alpha, Beta, Gamma, Delta match "a"; Epsilon (needle, no a? "Epsilon" has none) does not.
      expect(rows()).toEqual(["All Items4", "Untagged1", "reading3", "memory2", "design1"]);

      await userEvent.clear(screen.getByRole("searchbox"));
      await search("needle");
      // Only Epsilon: Tags nothing in it carries are left out.
      expect(rows()).toEqual(["All Items1", "Untagged0", "design1"]);

      await userEvent.clear(screen.getByRole("searchbox"));
      await search("memory");
      await userEvent.click(row(/^reading/));
      expect(titles()).toEqual(["Alpha", "Gamma"]);
      expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Results for “memory”");
      expect(screen.getByText("in reading")).toBeTruthy();
      expect(screen.getByRole("status").textContent).toBe("2 Items");
    });

    it("keeps the selected Tag in the rail even when no search result carries it", async () => {
      await show(a, b, c, d, e);
      await userEvent.click(row(/^design/));

      await search("alpha");

      expect(rows()).toContain("design0");
    });

    it("finds a Tag by name in the rail, typing it the way Tag names are written", async () => {
      await show(a, b, c, d, e);
      const find = screen.getByRole("textbox", { name: "Find a Tag" });

      await userEvent.type(find, "  READ");
      expect(rows()).toEqual(["All Items5", "Untagged1", "reading3"]);

      await userEvent.clear(find);
      await userEvent.type(find, "zebra");
      expect(screen.getByText("No Tag matches “zebra”.")).toBeTruthy();
    });

    it("says what didn't match in the Tag when a search finds nothing there, and Clear search keeps the Tag", async () => {
      await show(a, b, c, d, e);
      await userEvent.click(row(/^design/));
      await search("alpha");

      expect(await screen.findByRole("heading", { name: "Nothing here." })).toBeTruthy();
      expect(screen.getByText("No Items match “alpha” in design.")).toBeTruthy();

      await userEvent.click(screen.getByRole("button", { name: "Clear search" }));

      expect(titles()).toEqual(["Beta", "Epsilon"]);
      expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("design");
    });

    it("says in Untagged for the Untagged filter, and Clear on the heading drops both", async () => {
      await show(a, b, c, d, e);
      await userEvent.click(row(/^Untagged/));
      await search("delta");
      expect(screen.getByText("in Untagged")).toBeTruthy();

      await userEvent.click(screen.getByRole("button", { name: "Clear" }));

      expect(titles()).toHaveLength(5);
      expect(
        (screen.getByRole("searchbox", { name: "Search your Library" }) as HTMLInputElement).value,
      ).toBe("");
      expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("All Items");
    });

    it("is not offered on the empty Library", async () => {
      fetchItems.mockResolvedValue(empty);
      renderPage();
      await screen.findByRole("heading", { name: /nothing saved yet/i });

      expect(screen.queryByRole("complementary", { name: "Tags" })).toBeNull();
    });
  });

  describe("the Tags button on narrow screens", () => {
    const tag = (name: string) => ({ id: name, name, source: "user" });
    const x = card({ sourceUrl: "https://x.test/1", title: "Alpha", tags: [tag("memory")] });
    const y = card({ sourceUrl: "https://x.test/2", title: "Beta", tags: [] });

    it("opens the same list in a panel, and closes it on picking a row", async () => {
      await show(x, y);
      const button = screen.getByRole("button", { name: "Tags" });
      expect(button.getAttribute("aria-expanded")).toBe("false");
      expect(screen.queryByRole("group", { name: "Tags" })).toBeNull();

      await userEvent.click(button);

      expect(button.getAttribute("aria-expanded")).toBe("true");
      const panel = screen.getByRole("group", { name: "Tags" });
      expect(within(panel).getByRole("textbox", { name: "Find a Tag" })).toBeTruthy();
      expect(within(panel).getByRole("button", { name: "Untagged1" })).toBeTruthy();

      await userEvent.click(within(panel).getByRole("button", { name: "memory1" }));

      expect(button.getAttribute("aria-expanded")).toBe("false");
      expect(screen.queryByRole("group", { name: "Tags" })).toBeNull();
      expect(screen.getAllByRole("article")).toHaveLength(1);
      expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("memory");
    });

    it("stays closed when the screen goes wide and narrow again", async () => {
      let wide = false;
      const listeners = new Set<() => void>();
      vi.stubGlobal("matchMedia", (query: string) => ({
        get matches() {
          return query.includes("min-width") && wide;
        },
        addEventListener: (_: string, fn: () => void) => listeners.add(fn),
        removeEventListener: (_: string, fn: () => void) => listeners.delete(fn),
      }));
      await show(x, y);
      await userEvent.click(screen.getByRole("button", { name: "Tags" }));
      expect(screen.getByRole("group", { name: "Tags" })).toBeTruthy();

      act(() => {
        wide = true;
        listeners.forEach((fn) => fn());
      });
      act(() => {
        wide = false;
        listeners.forEach((fn) => fn());
      });

      expect(screen.queryByRole("group", { name: "Tags" })).toBeNull();
    });

    it("closes again when the button is pressed a second time", async () => {
      await show(x, y);
      const button = screen.getByRole("button", { name: "Tags" });
      await userEvent.click(button);
      await userEvent.click(button);

      expect(screen.queryByRole("group", { name: "Tags" })).toBeNull();
    });
  });

  describe("an empty Library", () => {
    it("tells a new User the Library is empty and why, with the way to get the extension", async () => {
      fetchItems.mockResolvedValue(empty);
      renderPage();

      expect((await screen.findByRole("heading", { level: 1 })).textContent).toBe(
        "Nothing saved yet.",
      );
      expect(screen.getByText(/saved with the Resonory extension for Chrome/i)).toBeTruthy();
      expect(screen.getByText(/brings back the ones you forgot/i)).toBeTruthy();
      expect(screen.getByRole("button", { name: "Add to Chrome" })).toBeTruthy();
    });

    it("says in a plain toast that the extension isn't on the Chrome Web Store yet when there is no address to open", async () => {
      fetchItems.mockResolvedValue(empty);
      const open = vi.spyOn(window, "open").mockReturnValue(null);
      renderPage();

      await userEvent.click(await screen.findByRole("button", { name: "Add to Chrome" }));

      await waitFor(() =>
        expect(toastTexts()).toEqual([expect.stringMatching(/isn.t on the Chrome Web Store yet/i)]),
      );
      // A plain toast, not an error, and not a line in the page.
      expect(errorToastTexts()).toEqual([]);
      expect(screen.queryByRole("status")).toBeNull();
      expect(open).not.toHaveBeenCalled();

      // Pressing it again does not stack a second one.
      await userEvent.click(screen.getByRole("button", { name: "Add to Chrome" }));
      expect(toastTexts()).toHaveLength(1);
    });

    it("opens the Chrome Web Store address in a new tab once there is one", async () => {
      storeUrl = "https://chromewebstore.google.com/detail/resonory";
      fetchItems.mockResolvedValue(empty);
      const open = vi.spyOn(window, "open").mockReturnValue(null);
      renderPage();

      await userEvent.click(await screen.findByRole("button", { name: "Add to Chrome" }));

      expect(open).toHaveBeenCalledWith(storeUrl, "_blank", "noopener,noreferrer");
      expect(toastTexts()).toEqual([]);
    });

    it("shows the Items and not the empty state as soon as there are Items", async () => {
      fetchItems.mockResolvedValue(list);
      renderPage();

      expect(await screen.findByText("Why we forget what we read")).toBeTruthy();
      expect(screen.queryByText("Nothing saved yet.")).toBeNull();
      expect(screen.queryByRole("button", { name: "Add to Chrome" })).toBeNull();
    });

    it("shows the quieter version, without the tour, to a User who had Items on this device", async () => {
      fetchItems.mockResolvedValueOnce(list);
      const first = renderPage();
      await screen.findByText("Why we forget what we read");
      first.unmount();

      // Later, the User has deleted them all.
      fetchItems.mockResolvedValue(empty);
      renderPage();

      expect((await screen.findByRole("heading", { level: 1 })).textContent).toBe("Nothing here.");
      expect(screen.getByRole("button", { name: "Get the extension" })).toBeTruthy();
      expect(screen.queryByText("Nothing saved yet.")).toBeNull();
      expect(screen.queryByText(/brings back the ones you forgot/i)).toBeNull();
      expect(screen.queryByRole("button", { name: "Add to Chrome" })).toBeNull();
    });

    it("keeps what a User had to that User, so another User on the same browser gets the first run", async () => {
      fetchItems.mockResolvedValueOnce(list);
      const first = renderPage();
      await screen.findByText("Why we forget what we read");
      first.unmount();

      signedIn = userOf("11111111-2222-4333-8444-555555555555");
      fetchItems.mockResolvedValue(empty);
      renderPage();

      expect((await screen.findByRole("heading", { level: 1 })).textContent).toBe(
        "Nothing saved yet.",
      );
    });

    it("still works when the browser won't let the page use storage", async () => {
      vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
        throw new Error("blocked");
      });
      vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
        throw new Error("blocked");
      });

      fetchItems.mockResolvedValueOnce(list);
      const withItems = renderPage();
      expect(await screen.findByText("Why we forget what we read")).toBeTruthy();
      withItems.unmount();

      fetchItems.mockResolvedValue(empty);
      renderPage();
      expect((await screen.findByRole("heading", { level: 1 })).textContent).toBe(
        "Nothing saved yet.",
      );
    });

    it("replaces the empty state with the first Item when the window is focused again", async () => {
      fetchItems.mockResolvedValueOnce(empty).mockResolvedValue(list);
      renderPage();
      await screen.findByText("Nothing saved yet.");

      fireEvent.focus(window);

      expect(await screen.findByText("Why we forget what we read")).toBeTruthy();
      expect(screen.queryByText("Nothing saved yet.")).toBeNull();
    });

    it("looks again every ten seconds while it is empty, and stops once there are Items", async () => {
      vi.useFakeTimers();
      fetchItems.mockResolvedValueOnce(empty).mockResolvedValue(list);
      renderPage();
      await act(async () => {});
      expect(screen.getByText("Nothing saved yet.")).toBeTruthy();

      await act(async () => {
        await vi.advanceTimersByTimeAsync(10_000);
      });
      expect(screen.getByText("Why we forget what we read")).toBeTruthy();

      await act(async () => {
        await vi.advanceTimersByTimeAsync(30_000);
      });
      expect(fetchItems).toHaveBeenCalledTimes(2);
    });

    it("keeps the empty state, calmly, when a later look fails", async () => {
      vi.useFakeTimers();
      fetchItems
        .mockResolvedValueOnce(empty)
        .mockRejectedValue(new ApiError("Down", "internal", 500));
      renderPage();
      await act(async () => {});

      await act(async () => {
        await vi.advanceTimersByTimeAsync(10_000);
      });

      expect(screen.getByText("Nothing saved yet.")).toBeTruthy();
      expect(toastTexts()).toEqual([]);
    });
  });
});
