import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ListItemsResponseSchema } from "@resonory/shared/schemas/items";
import { Toaster, toastTexts } from "@/test/toasts";

// Radix sizes, positions and focuses its menu with browser APIs jsdom does not have.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
Element.prototype.hasPointerCapture ??= () => false;
Element.prototype.scrollIntoView ??= () => {};

// One stable value, as the gate's context gives: the Library loads again when it changes.
const session = { endSession: vi.fn(), user: { id: "7f1c2b9e-1a2b-4c3d-8e9f-0a1b2c3d4e5f" } };
vi.mock("../session-gate", () => ({ useSession: () => session }));

// The API client is the boundary.
const fetchItems = vi.fn();
vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  fetchItems: () => fetchItems(),
  // Search by meaning has tests of its own (search-by-meaning.test.tsx); here it finds nothing.
  searchItems: () => Promise.resolve({ itemIds: [] }),
  // The Text has tests of its own (item-text.test.tsx); here it never arrives.
  fetchItem: () => new Promise(() => {}),
}));

const { LibraryItems } = await import("../library-items");

const FORGETTING = "0f8fad5b-d9cb-469f-a165-70867728950e";
const BREAD = "7c9e6679-7425-40de-944b-e07fc1f90ae7";

const tag = (name: string) => ({ id: name, name, source: "user" });

// An Item as the API sends it, with what a test cares about overridden.
const item = (over: Record<string, unknown>) => ({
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
const forgetting = item({
  id: FORGETTING,
  title: "Why we forget",
  sourceUrl: "https://www.example.com/forgetting",
  tags: [tag("memory")],
});
const bread = item({ id: BREAD, title: "Sourdough basics" });

/** The page with the app's one Toaster, as the root layout mounts it, once the Library has loaded. */
async function showLibrary(...items: Record<string, unknown>[]) {
  fetchItems.mockResolvedValue(ListItemsResponseSchema.parse({ items, nextCursor: null }));
  const page = render(
    <>
      <LibraryItems />
      <Toaster />
    </>,
  );
  await screen.findByRole("status");
  return { ...page, person: userEvent.setup() };
}

const cardOf = (title: string) => screen.getByRole("link", { name: title });
const view = () => screen.queryByRole("dialog");
const address = () => window.location.pathname + window.location.search;

/** The Library with one Item, opened from its card. */
async function openView(over: Record<string, unknown>) {
  const shown = item({ title: "Opened", ...over });
  const { person } = await showLibrary(shown);
  await person.click(cardOf(shown.title ?? shown.sourceUrl));
  return { person, dialog: within(view()!) };
}

describe("the Item view", () => {
  beforeEach(() => {
    session.endSession.mockReset();
    fetchItems.mockReset();
    // An entry of the test's own, so Back never reaches the last test's.
    window.history.pushState(null, "", "/dashboard");
  });

  it("opens from its card, at the Item's own address, with focus inside", async () => {
    const { person } = await showLibrary(forgetting, bread);

    await person.click(cardOf("Why we forget"));

    expect(screen.getByRole("dialog", { name: "Why we forget" })).toBeTruthy();
    expect(address()).toBe(`/dashboard?item=${FORGETTING}`);
    expect(view()!.contains(document.activeElement)).toBe(true);
  });

  it("opens from the keyboard", async () => {
    const { person } = await showLibrary(forgetting);
    cardOf("Why we forget").focus();

    await person.keyboard("{Enter}");

    expect(view()).toBeTruthy();
  });

  it("gives the browser its scroll restoring back when the Library is left", async () => {
    const { person, unmount } = await showLibrary(forgetting);
    await person.click(cardOf("Why we forget"));
    expect(window.history.scrollRestoration).toBe("manual");

    unmount();

    expect(window.history.scrollRestoration).toBe("auto");
  });

  it("leaves a click that asks for a new tab to the browser", async () => {
    const { person } = await showLibrary(forgetting);
    expect(cardOf("Why we forget").getAttribute("href")).toBe(`/dashboard?item=${FORGETTING}`);

    await person.keyboard("{Meta>}");
    await person.click(cardOf("Why we forget"));

    expect(view()).toBeNull();
  });

  it("stays closed when the card's source link, menu or delete confirmation is used", async () => {
    const { person } = await showLibrary(forgetting);

    await person.click(screen.getByRole("link", { name: "example.com" }));
    await person.click(screen.getByRole("button", { name: "More actions for Why we forget" }));
    await person.click(await screen.findByRole("menuitem", { name: "Delete Item…" }));
    const confirmation = await screen.findByRole("alertdialog");
    await person.click(within(confirmation).getByRole("heading"));
    await person.keyboard("{Enter}");

    expect(view()).toBeNull();
    expect(address()).toBe("/dashboard");
  });

  describe("what it shows", () => {
    it("shows everything the card holds, with nothing left out", async () => {
      const { dialog } = await openView({
        type: "video",
        sourceUrl: "https://www.example.com/watch",
        description: "All of the description.",
        tags: ["a", "b", "c", "d", "e"].map(tag),
      });

      for (const text of ["Video", "example.com", "March 15 2026", "All of the description."]) {
        expect(dialog.getByText(text)).toBeTruthy();
      }
      expect(dialog.getAllByRole("listitem").map((li) => li.textContent)).toEqual([
        "a",
        "b",
        "c",
        "d",
        "e",
      ]);
    });

    it("opens the source in a new tab", async () => {
      const { dialog } = await openView({ sourceUrl: "https://www.example.com/watch" });

      const link = dialog.getByRole("link", { name: "Open source" });
      expect(link.getAttribute("href")).toBe("https://www.example.com/watch");
      expect(link.getAttribute("target")).toBe("_blank");
      expect(link.getAttribute("rel")).toContain("noopener");
    });

    it("shows the Thumbnail, and nothing in its place when there is none or it won't load", async () => {
      const { person } = await showLibrary(
        item({ title: "With", thumbnailUrl: "https://cdn.example.com/t.jpg" }),
        item({ title: "Without" }),
      );
      await person.click(cardOf("Without"));
      expect(view()!.querySelector("img")).toBeNull();
      await person.keyboard("{Escape}");
      await waitFor(() => expect(address()).toBe("/dashboard"));

      await person.click(cardOf("With"));
      const thumbnail = view()!.querySelector("img")!;
      expect(thumbnail.getAttribute("src")).toBe("https://cdn.example.com/t.jpg");
      fireEvent.error(thumbnail);
      expect(view()!.querySelector("img")).toBeNull();
    });

    it("goes by the Source URL when the Item has no title, and has no empty parts", async () => {
      const { dialog } = await openView({ title: null, sourceUrl: "https://example.com/p" });

      expect(dialog.getByRole("heading").textContent).toBe("https://example.com/p");
      expect(dialog.queryByRole("list")).toBeNull();
    });

    it("says a Processing Item is Processing", async () => {
      const { dialog } = await openView({ status: "processing", type: null });

      expect(dialog.getByText("Processing")).toBeTruthy();
      expect(dialog.getByText("March 15 2026")).toBeTruthy();
    });

    it("says why a Failed Item failed", async () => {
      const { dialog } = await openView({
        status: "failed",
        failureMessage: "The page needs a login.",
      });

      expect(dialog.getByText("The page needs a login.")).toBeTruthy();
      expect(dialog.getByText("March 15 2026")).toBeTruthy();
    });
  });

  describe("closing", () => {
    const ways: [string, (person: ReturnType<typeof userEvent.setup>) => Promise<void>][] = [
      ["the close button", (person) => person.click(screen.getByRole("button", { name: "Close" }))],
      ["Escape", (person) => person.keyboard("{Escape}")],
      ["a press on the backdrop", (person) => person.click(view()!.parentElement!)],
    ];

    it.each(ways)("closes with %s, giving focus back to the card", async (_, close) => {
      const { person } = await showLibrary(forgetting, bread);
      await person.click(cardOf("Sourdough basics"));

      await close(person);

      expect(view()).toBeNull();
      expect(document.activeElement).toBe(cardOf("Sourdough basics"));
      await waitFor(() => expect(address()).toBe("/dashboard"));
    });

    it("goes back only once when it is closed twice in a hurry", async () => {
      window.history.replaceState(null, "", "/before");
      window.history.pushState(null, "", "/dashboard");
      const { person } = await showLibrary(forgetting);
      await person.click(cardOf("Why we forget"));

      await person.keyboard("{Escape}{Escape}");

      await waitFor(() => expect(address()).toBe("/dashboard"));
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(address()).toBe("/dashboard");
    });

    it("stays on the Library when the visitor arrived at the Item's address", async () => {
      window.history.replaceState(null, "", "/before");
      window.history.pushState(null, "", `/dashboard?item=${FORGETTING}`);
      const { person } = await showLibrary(forgetting);
      expect(view()).toBeTruthy();

      await person.keyboard("{Escape}");

      expect(view()).toBeNull();
      expect(address()).toBe("/dashboard");
      expect(document.activeElement).toBe(cardOf("Why we forget"));
    });
  });

  describe("in the browser's history", () => {
    it("is still open after a reload, and closing it then still leaves the Library", async () => {
      const first = await showLibrary(forgetting);
      await first.person.click(cardOf("Why we forget"));
      first.unmount();

      const { person } = await showLibrary(forgetting);
      expect(view()).toBeTruthy();

      await person.keyboard("{Escape}");
      expect(view()).toBeNull();
      await waitFor(() => expect(address()).toBe("/dashboard"));
    });

    it("closes on Back and opens again on Forward, with the search and Tag filter unchanged", async () => {
      const { person } = await showLibrary(forgetting, bread);
      const search = screen.getByRole<HTMLInputElement>("searchbox", {
        name: "Search your Library",
      });
      await person.type(search, "forget");
      await person.click(
        within(screen.getByRole("complementary", { name: "Tags" })).getByRole("button", {
          name: /memory/,
        }),
      );
      await person.click(cardOf("Why we forget"));
      const narrowed = () => {
        expect(search.value).toBe("forget");
        expect(screen.getByText("in memory")).toBeTruthy();
        expect(screen.getAllByRole("article")).toHaveLength(1);
      };

      window.history.back();
      await waitFor(() => expect(view()).toBeNull());
      narrowed();
      expect(document.activeElement).toBe(cardOf("Why we forget"));

      window.history.forward();
      await waitFor(() => expect(view()).toBeTruthy());
      narrowed();
      expect(fetchItems).toHaveBeenCalledTimes(1);
    });

    it("gives focus to the heading when the Library no longer shows the Item's card", async () => {
      const { person } = await showLibrary(forgetting, bread);
      await person.click(cardOf("Why we forget"));
      window.history.back();
      await waitFor(() => expect(view()).toBeNull());
      await person.type(
        screen.getByRole("searchbox", { name: "Search your Library" }),
        "sourdough",
      );
      window.history.forward();
      await waitFor(() => expect(view()).toBeTruthy());

      await person.keyboard("{Escape}");

      expect(document.activeElement).toBe(screen.getByRole("heading", { level: 1 }));
    });
  });

  describe("at the address of an Item that isn't in the Library", () => {
    const message = "That Item isn't in your Library. It may have been deleted.";

    it("shows the Library with a short message, and takes the address away", async () => {
      window.history.replaceState(null, "", "/dashboard?item=gone");
      await showLibrary(forgetting);

      expect(view()).toBeNull();
      expect(cardOf("Why we forget")).toBeTruthy();
      await waitFor(() => expect(toastTexts()).toEqual([message]));
      expect(address()).toBe("/dashboard");
    });

    it("does the same when the Library is empty", async () => {
      window.history.replaceState(null, "", "/dashboard?item=gone");
      fetchItems.mockResolvedValue(ListItemsResponseSchema.parse({ items: [], nextCursor: null }));
      render(
        <>
          <LibraryItems />
          <Toaster />
        </>,
      );

      expect(await screen.findByRole("heading", { name: /nothing/i })).toBeTruthy();
      await waitFor(() => expect(toastTexts()).toEqual([message]));
      expect(address()).toBe("/dashboard");
    });
  });
});
