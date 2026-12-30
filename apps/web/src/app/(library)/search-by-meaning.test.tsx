import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { ListItemsResponseSchema } from "@resonory/shared/schemas/items";
import { answerLater, item, type TestItem } from "@/test/library";
import { Toaster, toastTexts } from "@/test/toasts";

// One stable value, as the gate's context gives: the Library loads again when it changes.
const session = { endSession: vi.fn(), user: { id: "7f1c2b9e-1a2b-4c3d-8e9f-0a1b2c3d4e5f" } };
vi.mock("./session-gate", () => ({ useSession: () => session }));

// The API client is the boundary.
const fetchItems = vi.fn();
const searchItems = vi.fn<(query: string, signal: AbortSignal) => Promise<unknown>>();
const deleteItem = vi.fn();
vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  fetchItems: () => fetchItems(),
  // The Text has tests of its own (item-text.test.tsx); here it never arrives.
  fetchItem: () => new Promise(() => {}),
  searchItems: (query: string, signal: AbortSignal) => searchItems(query, signal),
  deleteItem: (itemId: string) => deleteItem(itemId),
}));

const { ApiError } = await import("@/lib/api");
const { LibraryItems } = await import("./library-items");

const sprint = item("Agile sprints", ["work"]);
const bread = item("Sourdough basics", ["baking"]);
const manifesto = item("The agile manifesto", ["reading"]);
const retro = item("Better retrospectives", ["work"]);
const standup = item("Short stand-ups");
const LIBRARY = [sprint, bread, manifesto, retro, standup];

const found = (...items: TestItem[]) => ({ itemIds: items.map(({ id }) => id) });

/** Draws the Library with the clock in the test's hands. */
async function showLibrary(items = LIBRARY) {
  fetchItems.mockResolvedValue(ListItemsResponseSchema.parse({ items, nextCursor: null }));
  render(
    <>
      <LibraryItems />
      <Toaster />
    </>,
  );
  await wait(0);
}

const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
/** The pause after which the server is asked. */
const pause = () => wait(300);
const field = () => screen.getByRole("searchbox", { name: "Search your Library" });
const type = (query: string) => fireEvent.change(field(), { target: { value: query } });
const titles = () =>
  screen.queryAllByRole("article").map((a) => within(a).getByRole("heading").textContent);
const heading = () => screen.getByRole("heading", { level: 1 }).textContent;
const count = () => screen.getByRole("status").textContent;
const queriesAsked = () => searchItems.mock.calls.map(([query]) => query);
const rail = () => screen.getByRole("complementary", { name: "Tags" });
const railRows = () =>
  within(rail())
    .getAllByRole("button")
    .map((row) => row.textContent);
const filterBy = (name: RegExp) => fireEvent.click(within(rail()).getByRole("button", { name }));

describe("searching the Library by meaning", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    session.endSession.mockReset();
    fetchItems.mockReset();
    deleteItem.mockReset();
    searchItems.mockReset().mockResolvedValue(found());
    window.history.replaceState(null, "", "/dashboard");
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("shows word matches at once, then the Items found by meaning below them, closest first", async () => {
    searchItems.mockResolvedValue(found(standup, sprint, retro));
    await showLibrary();

    type("agile");
    expect(titles()).toEqual(["Agile sprints", "The agile manifesto"]);

    await pause();
    // "Agile sprints" was found both ways: it stays where it was, once.
    expect(titles()).toEqual([
      "Agile sprints",
      "The agile manifesto",
      "Short stand-ups",
      "Better retrospectives",
    ]);
  });

  describe("asking the server", () => {
    it("asks once, 300 ms after the last change", async () => {
      await showLibrary();

      for (const query of ["agi", "agil", "agile"]) {
        type(query);
        await wait(299);
      }
      expect(queriesAsked()).toEqual([]);

      await wait(1);
      expect(queriesAsked()).toEqual(["agile"]);
      await wait(10_000);
      expect(queriesAsked()).toEqual(["agile"]);
    });

    it("never asks about a query under 3 characters, spaces around it aside", async () => {
      await showLibrary();

      for (const query of ["a", "ag", "  ag  ", "   "]) {
        type(query);
        await pause();
      }
      expect(queriesAsked()).toEqual([]);

      type(" agi ");
      await pause();
      expect(queriesAsked()).toEqual(["agi"]);
    });

    it("keeps the answer, and asks nothing new, when only spaces are added", async () => {
      searchItems.mockResolvedValue(found(retro));
      await showLibrary();
      type("agile teams");
      await pause();

      type("agile  teams ");
      expect(titles()).toEqual(["Better retrospectives"]);
      await pause();

      expect(queriesAsked()).toEqual(["agile teams"]);
    });

    it("asks about the first 200 characters of a longer query, all the API takes", async () => {
      searchItems.mockResolvedValue(found(retro));
      await showLibrary();
      const start = "a".repeat(199);

      type(`${start}🙂 and more`);
      await pause();
      type(`${start}🙂 and more again`);
      await pause();

      // The emoji would be cut in half, so it is left out.
      expect(queriesAsked()).toEqual([start]);
      expect(titles()).toEqual(["Better retrospectives"]);
    });

    it("asks nothing for the Tag filter, or for going back to an answered search's Item view", async () => {
      searchItems.mockResolvedValue(found(retro));
      await showLibrary();
      type("agile");
      await pause();

      filterBy(/^work/);
      fireEvent.click(screen.getByRole("link", { name: "Better retrospectives" }));
      fireEvent.click(screen.getByRole("button", { name: "Close" }));
      await pause();

      expect(queriesAsked()).toEqual(["agile"]);
      expect(titles()).toEqual(["Agile sprints", "Better retrospectives"]);
    });
  });

  describe("a query that changes", () => {
    it("cancels the request in flight, and ignores its answer if it still comes", async () => {
      const older = answerLater<unknown>();
      const newer = answerLater<unknown>();
      searchItems.mockReturnValueOnce(older.promise).mockReturnValueOnce(newer.promise);
      await showLibrary();
      type("agile");
      await pause();
      const signal = searchItems.mock.calls[0]![1];
      expect(signal.aborted).toBe(false);

      type("sourdough");
      expect(signal.aborted).toBe(true);
      await older.answer(found(standup));
      expect(titles()).toEqual(["Sourdough basics"]);

      await pause();
      await newer.answer(found(retro));
      expect(titles()).toEqual(["Sourdough basics", "Better retrospectives"]);
    });

    it("drops the last search's Items at once, and asks again when it is typed again", async () => {
      searchItems.mockResolvedValueOnce(found(retro)).mockResolvedValueOnce(found(standup));
      await showLibrary();
      type("agile");
      await pause();

      type("agile mani");
      expect(titles()).toEqual(["The agile manifesto"]);
      type("agile");
      expect(titles()).toEqual(["Agile sprints", "The agile manifesto"]);

      await pause();
      expect(titles()).toEqual(["Agile sprints", "The agile manifesto", "Short stand-ups"]);
    });

    it("shows the whole Library at once when cleared, whatever is still to come", async () => {
      const late = answerLater<unknown>();
      searchItems.mockReturnValue(late.promise);
      await showLibrary();
      type("retrospective habits");
      await pause();

      fireEvent.click(screen.getByRole("button", { name: "Clear search field" }));
      expect(titles()).toHaveLength(5);
      expect(heading()).toBe("All Items");

      await late.answer(found(retro));
      await pause();
      expect(titles()).toHaveLength(5);
      expect(queriesAsked()).toHaveLength(1);
    });
  });

  describe("with the rest of the Library", () => {
    it("adds the closest 20 that aren't word matches or missing from the Library", async () => {
      const matches = Array.from({ length: 25 }, (_, n) => item(`Agile ${n}`));
      const others = Array.from({ length: 22 }, (_, n) => item(`Other ${n}`));
      // The word matches are the closest, so they would use up the 20 if they counted.
      searchItems.mockResolvedValue(found(...matches, item("Saved elsewhere"), ...others));
      await showLibrary([...others, ...matches]);

      type("agile");
      await pause();

      expect(titles().slice().sort()).toEqual(
        [...matches, ...others.slice(0, 20)].map(({ title }) => title).sort(),
      );
      expect(count()).toBe("45 Items");
    });

    it("skips Items the Library doesn't hold", async () => {
      searchItems.mockResolvedValue(found(item("Saved elsewhere"), retro));
      await showLibrary();
      type("sourdough");
      await pause();

      expect(titles()).toEqual(["Sourdough basics", "Better retrospectives"]);
      expect(count()).toBe("2 Items");
    });

    it("counts them in the heading and the Tag rail, and filters them by Tag", async () => {
      searchItems.mockResolvedValue(found(standup, retro));
      await showLibrary();
      type("agile");
      expect(count()).toBe("2 Items");
      expect(railRows()).toEqual(["All Items2", "Untagged0", "reading1", "work1"]);

      await pause();
      expect(count()).toBe("4 Items");
      expect(railRows()).toEqual(["All Items4", "Untagged1", "work2", "reading1"]);

      filterBy(/^work/);
      expect(titles()).toEqual(["Agile sprints", "Better retrospectives"]);
      expect(count()).toBe("2 Items");
    });

    it("steps through them in the Item view in the order the grid shows", async () => {
      searchItems.mockResolvedValue(found(standup, retro, bread));
      await showLibrary();
      type("agile");
      await pause();
      const shown = () =>
        within(screen.getByRole("dialog")).getByRole("heading", { level: 2 }).textContent;
      const next = () => screen.getByRole<HTMLButtonElement>("button", { name: "Next Item" });

      fireEvent.click(screen.getByRole("link", { name: "Agile sprints" }));
      const seen = [shown()];
      while (!next().disabled) {
        fireEvent.click(next());
        seen.push(shown());
      }

      expect(seen).toEqual([
        "Agile sprints",
        "The agile manifesto",
        "Short stand-ups",
        "Better retrospectives",
        "Sourdough basics",
      ]);
    });

    it("steps from an Item the Tag filter hides to its neighbours in that order", async () => {
      searchItems.mockResolvedValue(found(standup, retro));
      window.history.replaceState(null, "", `/dashboard?item=${standup.id}`);
      await showLibrary();
      type("agile");
      await pause();
      fireEvent.click(within(document.querySelector("aside")!).getByText("work"));
      expect(document.querySelectorAll("article")).toHaveLength(2);

      fireEvent.click(screen.getByRole("button", { name: "Next Item" }));

      expect(window.location.search).toBe(`?item=${retro.id}`);
    });

    /** Deletes an Item from its card, with the API saying yes. */
    async function deleteFromCard(title: string) {
      deleteItem.mockResolvedValue(undefined);
      const button = screen.getByRole("button", { name: `More actions for ${title}` });
      fireEvent.keyDown(button, { key: "Enter" });
      await wait(0);
      fireEvent.click(screen.getByRole("menuitem", { name: "Delete Item…" }));
      await wait(0);
      fireEvent.click(screen.getByRole("button", { name: "Delete Item" }));
      await wait(0);
    }

    it("takes a deleted one out of the results, moving focus to the card after it", async () => {
      searchItems.mockResolvedValue(found(standup, bread, retro));
      await showLibrary();
      type("agile");
      await pause();

      await deleteFromCard("Short stand-ups");

      expect(titles()).toEqual([
        "Agile sprints",
        "The agile manifesto",
        "Sourdough basics",
        "Better retrospectives",
      ]);
      expect(count()).toBe("4 Items");
      expect(document.activeElement).toBe(
        screen.getByRole("button", { name: "More actions for Sourdough basics" }),
      );
      expect(queriesAsked()).toEqual(["agile"]);
    });

    it("leaves out an Item deleted while the answer was on its way", async () => {
      const late = answerLater<unknown>();
      searchItems.mockReturnValue(late.promise);
      await showLibrary();
      type("agile");
      await pause();

      await deleteFromCard("Agile sprints");
      await late.answer(found(sprint, retro));

      expect(titles()).toEqual(["The agile manifesto", "Better retrospectives"]);
    });

    describe("when the only card shown is deleted while the answer is on its way", () => {
      /** Leaves "Searching…" on the page, with focus on it, and returns the answer to come. */
      async function deleteTheOnlyMatch() {
        const late = answerLater<unknown>();
        searchItems.mockReturnValue(late.promise);
        await showLibrary();
        type("sourdough");
        await pause();
        await deleteFromCard("Sourdough basics");
        expect(heading()).toBe("Searching…");
        expect(document.activeElement).toBe(screen.getByRole("heading", { level: 1 }));
        return late;
      }

      it("keeps focus on the heading when Items arrive", async () => {
        const late = await deleteTheOnlyMatch();

        await late.answer(found(retro));

        expect(titles()).toEqual(["Better retrospectives"]);
        expect(heading()).toBe("Results for “sourdough”");
        expect(document.activeElement).toBe(screen.getByRole("heading", { level: 1 }));
      });

      it("keeps focus on the heading when nothing is found", async () => {
        const late = await deleteTheOnlyMatch();

        await late.answer(found());

        expect(heading()).toBe("Nothing here.");
        expect(document.activeElement).toBe(screen.getByRole("heading", { level: 1 }));
      });

      it("leaves focus where the User has moved it meanwhile", async () => {
        const late = await deleteTheOnlyMatch();
        act(() => field().focus());

        await late.answer(found(retro));

        expect(titles()).toEqual(["Better retrospectives"]);
        expect(document.activeElement).toBe(field());
      });
    });
  });

  describe("the grid", () => {
    const cards = () => screen.getAllByRole("article");
    const rises = () => cards().map((card) => card.className.includes("lg-rise"));

    it("keeps the cards already shown as they are, and adds the rest without a rise", async () => {
      searchItems.mockResolvedValue(found(retro));
      await showLibrary();
      type("agile");
      const before = cards();
      expect(rises()).toEqual([true, true]);

      await pause();

      expect(cards().slice(0, 2)).toEqual(before);
      before.forEach((card, index) => expect(cards()[index]).toBe(card));
      // Those still rising in finish: a card that lost its rise would jump into place.
      expect(rises()).toEqual([true, true, false]);
    });

    it("rises the cards in when the first ones are those found by meaning", async () => {
      searchItems.mockResolvedValue(found(retro, standup));
      await showLibrary();
      type("team rituals");
      await pause();

      expect(rises()).toEqual([true, true]);
    });
  });

  describe("when no words match", () => {
    it("says Searching… until the answer comes, then shows what it found", async () => {
      const late = answerLater<unknown>();
      searchItems.mockReturnValue(late.promise);
      await showLibrary();

      type("team rituals");
      expect(heading()).toBe("Searching…");
      expect(screen.queryByText("Nothing here.")).toBeNull();
      await pause();
      expect(heading()).toBe("Searching…");

      await late.answer(found(retro));
      expect(heading()).toBe("Results for “team rituals”");
      expect(titles()).toEqual(["Better retrospectives"]);
    });

    it("says Nothing here. only once both searches find nothing", async () => {
      await showLibrary();
      type("team rituals");
      expect(heading()).toBe("Searching…");

      await pause();

      expect(heading()).toBe("Nothing here.");
      expect(screen.getByText("No Items match “team rituals”.")).toBeTruthy();
    });

    it("says Nothing here. at once for a query too short to ask about", async () => {
      await showLibrary();
      type("zq");

      expect(heading()).toBe("Nothing here.");
    });

    it("says Searching… in a Tag no word match carries, as an Item found by meaning may", async () => {
      searchItems.mockResolvedValue(found(retro, bread));
      await showLibrary();
      filterBy(/^baking/);
      type("agile");
      expect(heading()).toBe("Searching…");

      await pause();

      expect(titles()).toEqual(["Sourdough basics"]);
    });
  });

  describe("for a screen reader", () => {
    it("announces the count politely when it changes, in the region already there", async () => {
      searchItems.mockResolvedValue(found(retro));
      await showLibrary();
      const status = screen.getByRole("status");
      type("agile");
      expect(status.textContent).toBe("2 Items");

      await pause();

      expect(screen.getByRole("status")).toBe(status);
      expect(status.getAttribute("aria-live")).toBe("polite");
      expect(status.textContent).toBe("3 Items");
    });

    it("doesn't say 0 Items while an answer that may find some is still to come", async () => {
      await showLibrary();
      type("team rituals");
      expect(count()).toBe("");

      await pause();

      expect(count()).toBe("0 Items");
    });
  });

  describe("when search by meaning fails", () => {
    it.each([
      ["the API says it failed", new ApiError("Something broke", "internal", 500)],
      ["there have been too many searches", new ApiError("Slow down", "rate_limited", 429)],
      ["the request never got there", new TypeError("Failed to fetch")],
    ])("leaves the word matches, with no message, when %s", async (_, error) => {
      searchItems.mockRejectedValue(error);
      await showLibrary();
      type("agile");
      await pause();

      expect(titles()).toEqual(["Agile sprints", "The agile manifesto"]);
      expect(toastTexts()).toEqual([]);
      expect(session.endSession).not.toHaveBeenCalled();

      type("team rituals");
      await pause();
      expect(heading()).toBe("Nothing here.");
      expect(toastTexts()).toEqual([]);
    });

    it("sends a User whose Session has ended to sign-in, with no message", async () => {
      searchItems.mockRejectedValue(new ApiError("Not signed in", "unauthorized", 401));
      await showLibrary();
      type("agile");
      await pause();

      expect(session.endSession).toHaveBeenCalledTimes(1);
      expect(toastTexts()).toEqual([]);
      expect(titles()).toEqual(["Agile sprints", "The agile manifesto"]);
    });

    it("says nothing of a request it cancelled, even one answered with an ended Session", async () => {
      const older = answerLater<unknown>();
      searchItems.mockReturnValueOnce(older.promise);
      await showLibrary();
      type("agile");
      await pause();
      type("");

      await older.fail(new ApiError("Not signed in", "unauthorized", 401));

      expect(session.endSession).not.toHaveBeenCalled();
      expect(titles()).toHaveLength(5);
    });
  });
});
