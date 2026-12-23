import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  ItemDetailSchema,
  ListItemsResponseSchema,
  type ItemDetail,
} from "@resonory/shared/schemas/items";
import { ApiError } from "@/lib/api";
import { Toaster, errorToastTexts, toastsGone, toastsSettleTo } from "@/test/toasts";

// One stable value, as the gate's context gives: the Library loads again when it changes.
const session = { endSession: vi.fn(), user: { id: "7f1c2b9e-1a2b-4c3d-8e9f-0a1b2c3d4e5f" } };
vi.mock("../session-gate", () => ({ useSession: () => session }));

// The API client is the boundary.
const fetchItems = vi.fn();
const fetchItem = vi.fn<(itemId: string) => Promise<ItemDetail>>();
vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  fetchItems: () => fetchItems(),
  fetchItem: (itemId: string) => fetchItem(itemId),
}));

const { LibraryItems } = await import("../library-items");

const item = (over: Record<string, unknown> = {}) => ({
  id: crypto.randomUUID(),
  type: "article",
  status: "ready",
  sourceUrl: "https://example.com/a",
  title: "Why we forget",
  description: null,
  thumbnailUrl: null,
  failureMessage: null,
  tags: [],
  createdAt: "2026-03-15T12:00:00.000Z",
  ...over,
});
type TestItem = ReturnType<typeof item>;

/** The Item as `GET /items/:itemId` sends it. */
const withText = (shown: TestItem, text: string | null) =>
  ItemDetailSchema.parse({ ...shown, text });

/** An answer the test gives when it chooses. */
function answerLater() {
  let answer!: (detail: ItemDetail) => void;
  let fail!: (error: Error) => void;
  const promise = new Promise<ItemDetail>((resolve, reject) => {
    answer = resolve;
    fail = reject;
  });
  return { promise, answer, fail };
}

async function showLibrary(...items: TestItem[]) {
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

const open = (person: ReturnType<typeof userEvent.setup>, title: string) =>
  person.click(screen.getByRole("link", { name: title }));
const dialog = () => within(screen.getByRole("dialog"));
const textSection = () => dialog().queryByRole("region");

const COULDNT_LOAD =
  "We couldn't load this Item's Text just now. Check your connection and try again.";

describe("an Item's Text in the Item view", () => {
  beforeEach(() => {
    session.endSession.mockReset();
    fetchItems.mockReset();
    fetchItem.mockReset();
    window.history.pushState(null, "", "/dashboard");
  });

  it("shows the card's details at once and fills in the Text, paragraph by paragraph", async () => {
    const shown = item({ description: "On memory." });
    const later = answerLater();
    fetchItem.mockReturnValue(later.promise);
    const person = await showLibrary(shown);

    await open(person, "Why we forget");

    expect(dialog().getByText("On memory.")).toBeTruthy();
    expect(textSection()).toBeNull();
    expect(fetchItem).toHaveBeenCalledWith(shown.id);

    await act(async () => later.answer(withText(shown, "First words.\n\nSecond words.")));

    const section = within(dialog().getByRole("region", { name: "Article" }));
    expect(section.getAllByRole("paragraph").map((p) => p.textContent)).toEqual([
      "First words.",
      "Second words.",
    ]);
  });

  it.each([
    ["article", "Article"],
    ["post", "Post"],
    ["video", "Captions"],
    ["audio", "Transcript or show notes"],
    ["pdf", "Text"],
    ["link", "Text"],
  ])("labels the Text of an Item of type %s “%s”", async (type, label) => {
    const shown = item({ type });
    fetchItem.mockResolvedValue(withText(shown, "Some words."));
    const person = await showLibrary(shown);

    await open(person, "Why we forget");

    expect(await dialog().findByRole("region", { name: label })).toBeTruthy();
    expect(dialog().getByRole("heading", { level: 3, name: label })).toBeTruthy();
  });

  it("shows no section, and no error, for an Item with no Text", async () => {
    const shown = item();
    const later = answerLater();
    fetchItem.mockReturnValue(later.promise);
    const person = await showLibrary(shown);
    await open(person, "Why we forget");

    await act(async () => later.answer(withText(shown, null)));

    expect(textSection()).toBeNull();
    expect(dialog().getAllByRole("heading")).toHaveLength(1);
    expect(errorToastTexts()).toEqual([]);
  });

  it("reports a failed load, and shows the Text once trying again works", async () => {
    const shown = item();
    fetchItem.mockRejectedValue(new TypeError("Failed to fetch"));
    const person = await showLibrary(shown);
    await open(person, "Why we forget");
    await toastsSettleTo([new RegExp(COULDNT_LOAD)]);
    expect(textSection()).toBeNull();

    // A try that fails again at once is reported again.
    await person.click(screen.getByRole("button", { name: "Try again" }));
    await waitFor(() => expect(fetchItem).toHaveBeenCalledTimes(2));
    await toastsSettleTo([new RegExp(COULDNT_LOAD)]);

    fetchItem.mockResolvedValue(withText(shown, "Here at last."));
    await person.click(screen.getByRole("button", { name: "Try again" }));

    expect(await dialog().findByText("Here at last.")).toBeTruthy();
    await toastsGone();
  });

  it("says so, with nothing to try again, when the Item is no longer in the Library", async () => {
    fetchItem.mockRejectedValue(new ApiError("Item not found", "not_found", 404));
    const person = await showLibrary(item());

    await open(person, "Why we forget");

    await toastsSettleTo(["This Item is no longer in your Library. It may have been deleted."]);
    expect(errorToastTexts()).toHaveLength(1);
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
  });

  it("takes the failure away when the view closes", async () => {
    fetchItem.mockRejectedValue(new TypeError("Failed to fetch"));
    const person = await showLibrary(item());
    await open(person, "Why we forget");
    await toastsSettleTo([new RegExp(COULDNT_LOAD)]);

    await person.click(dialog().getByRole("button", { name: "Close" }));

    await toastsGone();
  });

  it("goes to sign-in, with no error, when the Session has ended", async () => {
    fetchItem.mockRejectedValue(new ApiError("Sign in", "unauthorized", 401));
    const person = await showLibrary(item());

    await open(person, "Why we forget");

    await waitFor(() => expect(session.endSession).toHaveBeenCalledTimes(1));
    expect(errorToastTexts()).toEqual([]);
  });

  describe("when the User has moved on to another Item", () => {
    const first = item({ title: "First" });
    const second = item({ title: "Second" });

    /** Both Items opened in turn, the first one's answer still on its way. */
    async function moveOn() {
      const late = answerLater();
      fetchItem.mockImplementation((itemId) =>
        itemId === first.id
          ? late.promise
          : Promise.resolve(withText(second, "The second Item's words.")),
      );
      const person = await showLibrary(first, second);
      await open(person, "First");
      await person.click(dialog().getByRole("button", { name: "Next Item" }));
      expect(await dialog().findByText("The second Item's words.")).toBeTruthy();
      return late;
    }

    it("ignores the first Item's late Text", async () => {
      const late = await moveOn();

      await act(async () => late.answer(withText(first, "The first Item's words.")));

      expect(dialog().queryByText("The first Item's words.")).toBeNull();
      expect(dialog().getByText("The second Item's words.")).toBeTruthy();
    });

    it("ignores the first Item's late failure", async () => {
      const late = await moveOn();

      await act(async () => late.fail(new ApiError("Sign in", "unauthorized", 401)));

      expect(session.endSession).not.toHaveBeenCalled();
      expect(errorToastTexts()).toEqual([]);
    });

    it("never shows one Item's Text under another while the next one loads", async () => {
      fetchItem.mockImplementation((itemId) =>
        itemId === first.id
          ? Promise.resolve(withText(first, "The first Item's words."))
          : answerLater().promise,
      );
      const person = await showLibrary(first, second);
      await open(person, "First");
      expect(await dialog().findByText("The first Item's words.")).toBeTruthy();

      await person.click(dialog().getByRole("button", { name: "Next Item" }));

      expect(screen.getByRole("dialog", { name: "Second" })).toBeTruthy();
      expect(textSection()).toBeNull();
    });
  });

  describe("when the fetched Item is newer than its card", () => {
    const stale = item({ status: "processing", type: null, title: null });
    const finished = item({
      ...stale,
      status: "ready",
      type: "article",
      title: "Why we forget",
      description: "On memory.",
      tags: [{ id: "t1", name: "memory", source: "ai" }],
    });

    it("shows the fetched Item's details with its Text, and on its card", async () => {
      fetchItem.mockResolvedValue(withText(finished, "First words."));
      const person = await showLibrary(stale);

      await open(person, stale.sourceUrl);

      expect(
        await dialog().findByRole("heading", { level: 2, name: "Why we forget" }),
      ).toBeTruthy();
      expect(dialog().getByRole("region", { name: "Article" })).toBeTruthy();
      expect(dialog().getByText("On memory.")).toBeTruthy();
      expect(within(dialog().getByRole("list", { name: "Tags" })).getByText("memory")).toBeTruthy();
      expect(dialog().queryByText("Processing")).toBeNull();

      await person.click(dialog().getByRole("button", { name: "Close" }));
      const card = within(screen.getByRole("article"));
      expect(card.getByRole("link", { name: "Why we forget" })).toBeTruthy();
      expect(card.queryByText("Processing")).toBeNull();
    });

    it("does not replay the cards' rise", async () => {
      fetchItem.mockResolvedValue(withText(finished, null));
      const person = await showLibrary(stale);
      expect(screen.getByRole("article").className).toContain("lg-rise");

      await open(person, stale.sourceUrl);
      await dialog().findByRole("heading", { level: 2, name: "Why we forget" });

      expect(document.querySelector("article")!.className).not.toContain("lg-rise");
    });
  });

  describe("while the Item is Processing", () => {
    const processing = item({ status: "processing", type: null });
    const ready = item({ ...processing, status: "ready", type: "article" });
    const wait = (ms: number) => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));

    /** The Library loaded at the Item's own address, so its view is open, on a clock the test moves. */
    async function openAt(shown: TestItem) {
      vi.useFakeTimers();
      window.history.replaceState(null, "", `/dashboard?item=${shown.id}`);
      fetchItems.mockResolvedValue(
        ListItemsResponseSchema.parse({ items: [shown], nextCursor: null }),
      );
      render(
        <>
          <LibraryItems />
          <Toaster />
        </>,
      );
      await wait(0);
    }

    afterEach(() => {
      vi.useRealTimers();
      vi.restoreAllMocks();
    });

    it("looks again every five seconds and stops once it is Ready", async () => {
      fetchItem
        .mockResolvedValueOnce(withText(processing, null))
        .mockResolvedValueOnce(withText(processing, null))
        .mockResolvedValue(withText(ready, "Here at last."));
      await openAt(processing);
      expect(dialog().getByText("Processing")).toBeTruthy();

      await wait(5_000);
      expect(dialog().getByText("Processing")).toBeTruthy();
      await wait(5_000);

      expect(dialog().getByText("Here at last.")).toBeTruthy();
      expect(dialog().queryByText("Processing")).toBeNull();
      await wait(30_000);
      expect(fetchItem).toHaveBeenCalledTimes(3);
    });

    it("shows the failure message, and stops, once it is Failed", async () => {
      const failed = item({
        ...processing,
        status: "failed",
        failureMessage: "Couldn't read this page",
      });
      fetchItem
        .mockResolvedValueOnce(withText(processing, null))
        .mockResolvedValue(withText(failed, null));
      await openAt(processing);

      await wait(5_000);

      expect(dialog().getByText("Couldn't read this page")).toBeTruthy();
      await wait(30_000);
      expect(fetchItem).toHaveBeenCalledTimes(2);
    });

    it("carries on calmly when a later look fails", async () => {
      fetchItem
        .mockResolvedValueOnce(withText(processing, null))
        .mockRejectedValueOnce(new TypeError("Failed to fetch"))
        .mockResolvedValue(withText(ready, "Here at last."));
      await openAt(processing);

      await wait(5_000);
      expect(errorToastTexts()).toEqual([]);
      expect(dialog().getByText("Processing")).toBeTruthy();

      await wait(5_000);
      expect(dialog().getByText("Here at last.")).toBeTruthy();
    });

    it("goes to sign-in when a later look finds the Session has ended", async () => {
      fetchItem
        .mockResolvedValueOnce(withText(processing, null))
        .mockRejectedValue(new ApiError("Sign in", "unauthorized", 401));
      await openAt(processing);

      await wait(5_000);

      expect(session.endSession).toHaveBeenCalledTimes(1);
    });

    it("doesn't look while the tab is hidden", async () => {
      fetchItem.mockResolvedValue(withText(processing, null));
      await openAt(processing);
      const visibility = vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");

      await wait(30_000);
      expect(fetchItem).toHaveBeenCalledTimes(1);

      visibility.mockReturnValue("visible");
      await wait(5_000);
      expect(fetchItem).toHaveBeenCalledTimes(2);
    });

    it("stops looking when the view closes", async () => {
      fetchItem.mockResolvedValue(withText(processing, null));
      await openAt(processing);

      await act(async () => dialog().getByRole("button", { name: "Close" }).click());
      await wait(30_000);

      expect(fetchItem).toHaveBeenCalledTimes(1);
    });
  });
});
