import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ListItemsResponseSchema } from "@resonory/shared/schemas/items";
import { Toaster, errorToastTexts, toastTexts, toastsGone, toastsSettleTo } from "@/test/toasts";

// One stable value, as the gate's context gives: the Library loads again when it changes.
const session = { endSession: vi.fn(), user: { id: "7f1c2b9e-1a2b-4c3d-8e9f-0a1b2c3d4e5f" } };
vi.mock("../session-gate", () => ({ useSession: () => session }));

// The API client is the boundary. `ApiError` stays real so the page reads the same errors as the app.
const fetchItems = vi.fn();
const deleteItem = vi.fn<(itemId: string) => Promise<void>>();
vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  fetchItems: () => fetchItems(),
  // Search by meaning has tests of its own (search-by-meaning.test.tsx); here it finds nothing.
  searchItems: () => Promise.resolve({ itemIds: [] }),
  // The Text has tests of its own (item-text.test.tsx); here it never arrives.
  fetchItem: () => new Promise(() => {}),
  deleteItem: (itemId: string) => deleteItem(itemId),
}));

const { ApiError } = await import("@/lib/api");
const { LibraryItems } = await import("../library-items");

const item = (title: string, tag?: string) => ({
  id: crypto.randomUUID(),
  type: "article",
  status: "ready",
  sourceUrl: "https://example.com/a",
  title,
  description: null,
  thumbnailUrl: null,
  failureMessage: null,
  tags: tag ? [{ id: tag, name: tag, source: "user" }] : [],
  createdAt: "2026-03-15T12:00:00.000Z",
});

/** The Library with these Items, once it has loaded. */
async function showLibrary(...items: ReturnType<typeof item>[]) {
  fetchItems.mockResolvedValue(ListItemsResponseSchema.parse({ items, nextCursor: null }));
  render(
    <>
      <LibraryItems />
      <Toaster />
    </>,
  );
  await screen.findByRole("status");
  return userEvent.setup();
}

type Person = ReturnType<typeof userEvent.setup>;

const cardOf = (title: string) => screen.getByRole("link", { name: title });
const menuOf = (title: string) => screen.getByRole("button", { name: `More actions for ${title}` });
const view = () => screen.queryByRole("dialog");
const confirmation = () => screen.queryByRole("alertdialog");
const deleteButton = () => within(view()!).getByRole("button", { name: "Delete" });
const confirm = (person: Person) =>
  person.click(within(confirmation()!).getByRole("button", { name: "Delete Item" }));
const address = () => window.location.pathname + window.location.search;

/** Opens an Item's view from its card and deletes the Item there. */
async function deleteFromView(person: Person, title: string) {
  await person.click(cardOf(title));
  await person.click(deleteButton());
  await confirm(person);
}

/** Goes one step in the browser's history and waits until it has arrived. */
async function travel(step: "back" | "forward") {
  const arrived = new Promise((resolve) =>
    window.addEventListener("popstate", resolve, { once: true }),
  );
  window.history[step]();
  await arrived;
}

describe("deleting an Item from its view", () => {
  beforeEach(() => {
    session.endSession.mockReset();
    fetchItems.mockReset();
    deleteItem.mockReset().mockResolvedValue();
    // Entries of the test's own, so Back never reaches the last test's.
    window.history.pushState(null, "", "/before");
    window.history.pushState(null, "", "/dashboard");
  });

  it("asks to confirm over the view, and cancelling returns to it", async () => {
    const person = await showLibrary(item("Aaaa"));
    await person.click(cardOf("Aaaa"));

    await person.click(deleteButton());
    expect(screen.getByRole("alertdialog", { name: "Delete this Item?" })).toBeTruthy();
    await person.keyboard("{Escape}");

    expect(confirmation()).toBeNull();
    expect(view()).toBeTruthy();
    expect(document.activeElement).toBe(deleteButton());
    expect(deleteItem).not.toHaveBeenCalled();
  });

  it("keeps the arrow keys from moving to another Item while the confirmation is open", async () => {
    const [first, second, third] = [item("Aaaa"), item("Bbbb"), item("Cccc")];
    const person = await showLibrary(first, second, third);
    await person.click(cardOf("Bbbb"));
    await person.click(deleteButton());
    expect(confirmation()!.contains(document.activeElement)).toBe(true);

    await person.keyboard("{ArrowRight}");
    expect(address()).toBe(`/dashboard?item=${second.id}`);
    await person.keyboard("{ArrowLeft}");
    expect(address()).toBe(`/dashboard?item=${second.id}`);

    await person.keyboard("{Escape}{ArrowRight}");
    expect(address()).toBe(`/dashboard?item=${third.id}`);
  });

  it("closes the view, takes the card away and focuses the next card, with nothing said", async () => {
    const [first, second, third] = [item("Aaaa"), item("Bbbb"), item("Cccc")];
    const person = await showLibrary(first, second, third);

    await deleteFromView(person, "Bbbb");

    await waitFor(() => expect(screen.queryByText("Bbbb")).toBeNull());
    expect(deleteItem).toHaveBeenCalledExactlyOnceWith(second.id);
    expect(view()).toBeNull();
    expect(document.activeElement).toBe(menuOf("Cccc"));
    await waitFor(() => expect(address()).toBe("/dashboard"));
    await toastsSettleTo([]);
  });

  it("leaves no address to go back or forward to", async () => {
    const person = await showLibrary(item("Aaaa"), item("Bbbb"));
    await deleteFromView(person, "Aaaa");
    await waitFor(() => expect(screen.queryByText("Aaaa")).toBeNull());
    await waitFor(() => expect(window.history.state).toBeNull());

    await travel("forward");
    expect(address()).toBe("/dashboard");
    await travel("back");
    expect(address()).toBe("/dashboard");
    await travel("back");
    expect(address()).toBe("/before");

    expect(view()).toBeNull();
    expect(toastTexts()).toEqual([]);
  });

  it("deletes the Item moved to, not the one opened, and leaves no address to return to", async () => {
    const [opened, movedTo, after] = [item("Aaaa"), item("Bbbb"), item("Cccc")];
    const person = await showLibrary(opened, movedTo, after);
    await person.click(cardOf("Aaaa"));
    await person.click(within(view()!).getByRole("button", { name: "Next Item" }));

    await person.click(deleteButton());
    await confirm(person);

    await waitFor(() => expect(screen.queryByText("Bbbb")).toBeNull());
    expect(deleteItem).toHaveBeenCalledExactlyOnceWith(movedTo.id);
    expect(view()).toBeNull();
    expect(document.activeElement).toBe(menuOf("Cccc"));
    await waitFor(() => expect(window.history.state).toBeNull());

    await travel("forward");
    expect(address()).toBe("/dashboard");
    expect(view()).toBeNull();
    await travel("back");
    expect(address()).toBe("/dashboard");
    expect(view()).toBeNull();
    expect(toastTexts()).toEqual([]);
  });

  it("stays on the Library when the visitor arrived at the Item's address", async () => {
    const [arrivedAt, other] = [item("Aaaa"), item("Bbbb")];
    window.history.replaceState(null, "", `/dashboard?item=${arrivedAt.id}`);
    const person = await showLibrary(arrivedAt, other);

    await person.click(deleteButton());
    await confirm(person);

    await waitFor(() => expect(screen.queryByText("Aaaa")).toBeNull());
    expect(view()).toBeNull();
    expect(address()).toBe("/dashboard");
    expect(document.activeElement).toBe(menuOf("Bbbb"));
  });

  it("focuses the empty Library's heading when the only Item goes", async () => {
    const person = await showLibrary(item("Aaaa"));

    await deleteFromView(person, "Aaaa");

    const heading = await screen.findByRole("heading", { level: 1, name: /nothing/i });
    expect(document.activeElement).toBe(heading);
    expect(view()).toBeNull();
    await toastsSettleTo([]);
  });

  it("does not replay the cards' rise", async () => {
    const person = await showLibrary(item("Aaaa"), item("Bbbb"));
    expect(screen.getAllByRole("article")[0]!.className).toContain("lg-rise");

    await deleteFromView(person, "Aaaa");

    await waitFor(() => expect(screen.queryByText("Aaaa")).toBeNull());
    expect(screen.getByRole("article").className).not.toContain("lg-rise");
  });

  it("reports a failure and leaves the view open for another try", async () => {
    deleteItem.mockRejectedValueOnce(new ApiError("Something broke on our side", "internal", 500));
    const [failing, other] = [item("Aaaa"), item("Bbbb")];
    const person = await showLibrary(failing, other);

    await deleteFromView(person, "Aaaa");

    await toastsSettleTo(["Something broke on our side"]);
    expect(errorToastTexts()).toHaveLength(1);
    expect(address()).toBe(`/dashboard?item=${failing.id}`);
    await person.click(within(confirmation()!).getByRole("button", { name: "Cancel" }));
    expect(view()).toBeTruthy();
    expect(document.activeElement).toBe(deleteButton());

    await person.click(deleteButton());
    await confirm(person);
    await waitFor(() => expect(screen.queryByText("Aaaa")).toBeNull());
    expect(view()).toBeNull();
  });

  it("takes a failure's toast away with the view, whose card is still in the Library", async () => {
    deleteItem.mockRejectedValue(new ApiError("Something broke on our side", "internal", 500));
    const person = await showLibrary(item("Aaaa"), item("Bbbb"));
    await deleteFromView(person, "Aaaa");
    await toastsSettleTo(["Something broke on our side"]);
    await person.click(within(confirmation()!).getByRole("button", { name: "Cancel" }));

    await person.click(within(view()!).getByRole("button", { name: "Close" }));

    await toastsGone();
    expect(menuOf("Aaaa")).toBeTruthy();
  });

  it("still takes the card away when Back closed the view while the delete was running", async () => {
    let answer = () => {};
    deleteItem.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    const person = await showLibrary(item("Aaaa"), item("Bbbb"));
    await deleteFromView(person, "Aaaa");

    await travel("back");
    await waitFor(() => expect(view()).toBeNull());
    answer();

    await waitFor(() => expect(screen.queryByText("Aaaa")).toBeNull());
    expect(address()).toBe("/dashboard");
    expect(document.activeElement).toBe(menuOf("Bbbb"));
  });

  it("leaves focus in another Item's view that was opened while the delete was running", async () => {
    let answer = () => {};
    deleteItem.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    const person = await showLibrary(item("Aaaa"), item("Bbbb"), item("Cccc"));
    await deleteFromView(person, "Aaaa");
    await travel("back");
    await waitFor(() => expect(view()).toBeNull());
    await person.click(cardOf("Cccc"));

    answer();

    await waitFor(() => expect(screen.queryByText("Aaaa")).toBeNull());
    expect(document.activeElement).toBe(screen.getByRole("dialog", { name: "Cccc" }));
  });

  describe("when the search or Tag filter hides its card", () => {
    /** Opens an Item, leaves with Back, narrows the Library, and comes back to the Item with Forward. */
    async function reopenUnder(person: Person, title: string, narrow: () => Promise<void>) {
      await person.click(cardOf(title));
      await travel("back");
      await waitFor(() => expect(view()).toBeNull());
      await narrow();
      await travel("forward");
      await waitFor(() => expect(view()).toBeTruthy());
    }
    const search = (person: Person, query: string) =>
      person.type(screen.getByRole("searchbox", { name: "Search your Library" }), query);

    it("focuses the nearest card still shown after it, not the heading", async () => {
      const person = await showLibrary(
        item("Match one"),
        item("Hidden"),
        item("Also hidden"),
        item("Match two"),
      );
      await reopenUnder(person, "Hidden", () => search(person, "match"));

      await person.click(deleteButton());
      await confirm(person);

      await waitFor(() => expect(view()).toBeNull());
      expect(document.activeElement).toBe(menuOf("Match two"));
      expect(screen.getAllByRole("article")).toHaveLength(2);
    });

    it("focuses the nearest one before it when a Tag filter shows none after it", async () => {
      const person = await showLibrary(
        item("Tagged one", "memory"),
        item("Tagged two", "memory"),
        item("Hidden"),
      );
      await reopenUnder(person, "Hidden", () =>
        person.click(
          within(screen.getByRole("complementary", { name: "Tags" })).getByRole("button", {
            name: /memory/,
          }),
        ),
      );

      await person.click(deleteButton());
      await confirm(person);

      await waitFor(() => expect(view()).toBeNull());
      expect(document.activeElement).toBe(menuOf("Tagged two"));
    });

    it("focuses the heading when no card is shown", async () => {
      const person = await showLibrary(item("Aaaa"), item("Bbbb"));
      await reopenUnder(person, "Aaaa", () => search(person, "nothing like it"));

      await person.click(deleteButton());
      await confirm(person);

      await waitFor(() => expect(view()).toBeNull());
      const heading = await screen.findByRole("heading", { name: "Nothing here." });
      expect(document.activeElement).toBe(heading);
    });
  });
});
