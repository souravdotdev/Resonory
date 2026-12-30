import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ListItemsResponseSchema } from "@resonory/shared/schemas/items";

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

const idOf = (n: number) => `0f8fad5b-d9cb-469f-a165-00000000000${n}`;

const item = (n: number, title: string, tag?: string) => ({
  id: idOf(n),
  type: "article",
  status: "ready",
  sourceUrl: `https://example.com/${n}`,
  title,
  description: null,
  thumbnailUrl: null,
  failureMessage: null,
  tags: tag ? [{ id: tag, name: tag, source: "user" }] : [],
  createdAt: "2026-03-15T12:00:00.000Z",
});

const LIBRARY = [
  item(1, "Bread one", "baking"),
  item(2, "Memory"),
  item(3, "Bread two", "baking"),
  item(4, "Bread three"),
  item(5, "Cake", "baking"),
];

async function showLibrary(items = LIBRARY) {
  fetchItems.mockResolvedValue(ListItemsResponseSchema.parse({ items, nextCursor: null }));
  render(<LibraryItems />);
  await screen.findByRole("status");
  return userEvent.setup();
}

type Person = Awaited<ReturnType<typeof showLibrary>>;

const filterByBaking = (person: Person) =>
  person.click(
    within(screen.getByRole("complementary", { name: "Tags" })).getByRole("button", {
      name: /baking/,
    }),
  );

const cardOf = (title: string) => screen.getByRole("link", { name: title });
const view = () => screen.queryByRole("dialog");
const shown = () => within(view()!).getByRole("heading", { level: 2 }).textContent;
const address = () => window.location.pathname + window.location.search;
const previous = () => screen.getByRole<HTMLButtonElement>("button", { name: "Previous Item" });
const next = () => screen.getByRole<HTMLButtonElement>("button", { name: "Next Item" });

describe("moving between Items in the Item view", () => {
  beforeEach(() => {
    fetchItems.mockReset();
    // Entries of the test's own, so Back never reaches the last test's.
    window.history.pushState(null, "", "/before");
    window.history.pushState(null, "", "/dashboard");
  });

  it("moves with the buttons in Library order, which are disabled at the first and last Item", async () => {
    const person = await showLibrary();
    await person.click(cardOf("Bread one"));
    expect(previous().disabled).toBe(true);

    const seen = [shown()];
    while (!next().disabled) {
      await person.click(next());
      seen.push(shown());
    }
    expect(seen).toEqual(["Bread one", "Memory", "Bread two", "Bread three", "Cake"]);

    await person.click(previous());
    expect(shown()).toBe("Bread three");
    expect(next().disabled).toBe(false);
  });

  it("moves only through the Items the search and Tag filter show", async () => {
    const person = await showLibrary();
    await person.type(screen.getByRole("searchbox", { name: "Search your Library" }), "bread");
    await filterByBaking(person);
    await person.click(cardOf("Bread one"));

    await person.click(next());

    expect(shown()).toBe("Bread two");
    expect(next().disabled).toBe(true);
  });

  describe("from an Item the search or Tag filter hides", () => {
    /** Opens an Item, goes Back to the Library, hides the Item with `hide`, and reopens it with Forward. */
    async function reopenHidden(title: string, hide: (person: Person) => Promise<void>) {
      const person = await showLibrary();
      await person.click(cardOf(title));
      window.history.back();
      await waitFor(() => expect(view()).toBeNull());
      await hide(person);
      expect(screen.queryByRole("link", { name: title })).toBeNull();
      window.history.forward();
      await waitFor(() => expect(view()).toBeTruthy());
      return person;
    }

    const search = (text: string) => (person: Person) =>
      person.type(screen.getByRole("searchbox", { name: "Search your Library" }), text);

    it("moves to the nearest shown Item on each side of its place", async () => {
      const person = await reopenHidden("Memory", search("bread"));

      await person.click(next());
      expect(shown()).toBe("Bread two");
      await person.click(previous());
      expect(shown()).toBe("Bread one");
    });

    it("moves with the arrow keys too, past every Item the Tag filter hides", async () => {
      const person = await reopenHidden("Bread three", filterByBaking);

      await person.keyboard("{ArrowRight}");
      expect(shown()).toBe("Cake");
      await person.keyboard("{ArrowLeft}");
      expect(shown()).toBe("Bread two");
    });

    it("disables only the button with no shown Item on its side", async () => {
      await reopenHidden("Memory", search("cake"));

      expect(previous().disabled).toBe(true);
      expect(next().disabled).toBe(false);
    });

    it("disables both buttons when nothing is shown", async () => {
      await reopenHidden("Memory", search("nothing like it"));

      expect(previous().disabled).toBe(true);
      expect(next().disabled).toBe(true);
    });
  });

  it("keeps the address on the shown Item, and one Back closes the view", async () => {
    const person = await showLibrary();
    await person.click(cardOf("Bread one"));
    await person.click(next());
    await person.click(next());
    expect(address()).toBe(`/dashboard?item=${idOf(3)}`);

    window.history.back();

    await waitFor(() => expect(view()).toBeNull());
    expect(address()).toBe("/dashboard");
    expect(document.activeElement).toBe(cardOf("Bread two"));
  });

  it("shows the next Item from its top, the last one's scroll forgotten", async () => {
    const person = await showLibrary();
    await person.click(cardOf("Bread one"));
    view()!.scrollTop = 300;

    await person.click(next());

    expect(view()!.scrollTop).toBe(0);
  });

  it("keeps focus on the button, or on the view once the button is disabled", async () => {
    const person = await showLibrary();
    await person.click(cardOf("Bread three"));
    await person.click(previous());
    expect(document.activeElement).toBe(previous());

    await person.click(next());
    await person.click(next());

    expect(next().disabled).toBe(true);
    expect(document.activeElement).toBe(view());
  });

  it("still closes onto the Library when the visitor arrived at an Item's address", async () => {
    window.history.replaceState(null, "", `/dashboard?item=${idOf(1)}`);
    const person = await showLibrary();
    await person.click(next());

    await person.click(screen.getByRole("button", { name: "Close" }));

    expect(view()).toBeNull();
    expect(address()).toBe("/dashboard");
    expect(document.activeElement).toBe(cardOf("Memory"));
  });

  describe("with the arrow keys", () => {
    async function openMemory() {
      const person = await showLibrary();
      await person.click(cardOf("Memory"));
      return person;
    }

    it("moves on Right and back on Left, and stops at the ends", async () => {
      const person = await openMemory();

      await person.keyboard("{ArrowRight}");
      expect(shown()).toBe("Bread two");
      await person.keyboard("{ArrowLeft}{ArrowLeft}");
      expect(shown()).toBe("Bread one");
      await person.keyboard("{ArrowLeft}");
      expect(shown()).toBe("Bread one");
    });

    it("leaves the browser's own shortcuts alone", async () => {
      const person = await openMemory();

      await person.keyboard("{Alt>}{ArrowLeft}{/Alt}{Meta>}{ArrowRight}{/Meta}");

      expect(shown()).toBe("Memory");
    });

    it("moves one Item for a key held down", async () => {
      const person = await openMemory();

      await person.keyboard("{ArrowRight>5/}");

      expect(shown()).toBe("Bread two");
    });

    it("moves while Play has focus, and stays put once the player has it", async () => {
      const film = { type: "video", sourceUrl: "https://youtu.be/dQw4w9WgXcQ" };
      const person = await showLibrary([
        item(1, "Before"),
        { ...item(2, "Film"), ...film },
        { ...item(3, "Second film"), ...film },
        item(4, "After"),
      ]);
      await person.click(cardOf("Film"));
      act(() => screen.getByRole("button", { name: "Play" }).focus());
      await person.keyboard("{ArrowRight}");
      expect(shown()).toBe("Second film");

      await person.click(screen.getByRole("button", { name: "Play" }));
      // Beside the player, where Play leaves focus; then on a stand-in for a player's own control.
      const player = screen.getByRole("group", { name: "Player" });
      expect(document.activeElement).toBe(player);
      await person.keyboard("{ArrowRight}");
      expect(shown()).toBe("Second film");
      const control = player.appendChild(document.createElement("button"));
      act(() => control.focus());
      await person.keyboard("{ArrowRight}");
      expect(shown()).toBe("Second film");

      act(() => screen.getByRole("button", { name: "Close" }).focus());
      await person.keyboard("{ArrowRight}");
      expect(shown()).toBe("After");
    });

    it("stays put while something outside the view has focus, such as a player's own menu", async () => {
      const person = await openMemory();
      const menu = document.body.appendChild(document.createElement("button"));
      menu.focus();

      await person.keyboard("{ArrowRight}");
      menu.remove();

      expect(shown()).toBe("Memory");
    });
  });
});
