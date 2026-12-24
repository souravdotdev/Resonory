import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  ItemDetailSchema,
  ListItemsResponseSchema,
  type ItemDetail,
  type ItemTagsResponse,
} from "@resonory/shared/schemas/items";
import { Toaster, errorToastTexts, toastTexts, toastsGone, toastsSettleTo } from "@/test/toasts";

// One stable value, as the gate's context gives: the Library loads again when it changes.
const session = { endSession: vi.fn(), user: { id: "7f1c2b9e-1a2b-4c3d-8e9f-0a1b2c3d4e5f" } };
vi.mock("../session-gate", () => ({ useSession: () => session }));

// The API client is the boundary. `ApiError` stays real so the page reads the same errors as the app.
const fetchItems = vi.fn();
const fetchItem = vi.fn<(itemId: string) => Promise<ItemDetail>>();
const untagItem = vi.fn<(itemId: string, tagId: string) => Promise<ItemTagsResponse>>();
vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  fetchItems: () => fetchItems(),
  fetchItem: (itemId: string) => fetchItem(itemId),
  untagItem: (itemId: string, tagId: string) => untagItem(itemId, tagId),
}));

const { ApiError } = await import("@/lib/api");
const { LibraryItems } = await import("../library-items");

const tag = (name: string, source: "ai" | "user" = "user") => ({ id: `tag-${name}`, name, source });

const item = (title: string, tags: string[] = [], over: Record<string, unknown> = {}) => ({
  id: crypto.randomUUID(),
  type: "article",
  status: "ready",
  sourceUrl: "https://example.com/a",
  title,
  description: null,
  thumbnailUrl: null,
  failureMessage: null,
  tags: tags.map((name) => tag(name)),
  createdAt: "2026-03-15T12:00:00.000Z",
  ...over,
});
type TestItem = ReturnType<typeof item>;

/** An answer the test gives when it chooses. */
function answerLater<T>() {
  let answer!: (value: T) => void;
  let fail!: (error: Error) => void;
  const promise = new Promise<T>((resolve, reject) => {
    answer = resolve;
    fail = reject;
  });
  return {
    promise,
    answer: (value: T) => act(async () => answer(value)),
    fail: (error: Error) => act(async () => fail(error)),
  };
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
type Person = ReturnType<typeof userEvent.setup>;

const open = (person: Person, title: string) =>
  person.click(screen.getByRole("link", { name: title }));
const view = () => screen.getByRole("dialog");
const inView = () => within(view());
const crossOf = (name: string) => inView().getByRole("button", { name: `Take off ${name}` });
const press = (person: Person, button: string) =>
  person.click(inView().getByRole("button", { name: button }));

/** The Tag names on the open Item, in order. */
const tagsInView = () => {
  const list = inView().queryByRole("list", { name: "Tags" });
  return list
    ? within(list)
        .getAllByRole("listitem")
        .map((chip) => chip.textContent)
    : [];
};
/** What an Item's card says, Tags included. The card is behind the view, so it is found by its text. */
const cardText = (title: string) =>
  [...document.querySelectorAll("article")].find((card) => card.textContent?.includes(title))
    ?.textContent;
/** The one live region that says what has become of a Tag change. The heading's count is another, a `status`. */
const announcer = () => {
  const regions = document.querySelectorAll('[aria-live="polite"].sr-only');
  expect(regions).toHaveLength(1);
  return regions[0]!;
};
const rail = () => within(screen.getByRole("complementary", { name: "Tags" }));

beforeEach(() => {
  session.endSession.mockReset();
  fetchItems.mockReset();
  // An Item's own load has tests below; elsewhere it never arrives.
  fetchItem.mockReset().mockReturnValue(new Promise(() => {}));
  untagItem.mockReset();
  window.history.pushState(null, "", "/dashboard");
});

describe("taking a Tag off in the Item view", () => {
  it("takes the Tag off the Item, its card and the Tag rail", async () => {
    const opened = item("Aaaa", ["memory", "learning"]);
    untagItem.mockResolvedValue([tag("learning")]);
    const person = await showLibrary(opened, item("Bbbb", ["learning"]));
    await open(person, "Aaaa");

    await person.click(crossOf("memory"));

    await waitFor(() => expect(tagsInView()).toEqual(["learning"]));
    expect(untagItem).toHaveBeenCalledExactlyOnceWith(opened.id, "tag-memory");
    expect(cardText("Aaaa")).not.toContain("memory");
    expect(rail().queryByRole("button", { name: /memory/ })).toBeNull();
    expect(rail().getByRole("button", { name: /learning/ }).textContent).toContain("2");
  });

  it.each([
    ["Processing", { status: "processing", type: null }],
    ["Ready", {}],
    ["Failed", { status: "failed", failureMessage: "Couldn't read this page" }],
  ])("works for a %s Item, and for a Tag the AI put on", async (_status, over) => {
    untagItem.mockResolvedValue([]);
    const person = await showLibrary(
      item("Aaaa", [], { ...over, tags: [tag("memory", "ai")] }),
      item("Bbbb"),
    );
    await open(person, "Aaaa");

    await person.click(crossOf("memory"));

    await waitFor(() => expect(tagsInView()).toEqual([]));
  });

  it("keeps the Tag, dimmed, until the API confirms, and ignores a second press", async () => {
    const later = answerLater<ItemTagsResponse>();
    untagItem.mockReturnValue(later.promise);
    const person = await showLibrary(item("Aaaa", ["memory", "learning"]));
    await open(person, "Aaaa");

    await person.dblClick(crossOf("memory"));

    expect(untagItem).toHaveBeenCalledTimes(1);
    expect(tagsInView()).toEqual(["memory", "learning"]);
    expect(crossOf("memory").getAttribute("aria-disabled")).toBe("true");
    expect(crossOf("memory").closest("li")!.className).toContain("opacity-50");
    expect(crossOf("learning").closest("li")!.className).not.toContain("opacity-50");

    await later.answer([tag("learning")]);
    expect(tagsInView()).toEqual(["learning"]);
  });

  it("sends an Item's changes one after another, so two quick ones both hold", async () => {
    const [first, second] = [answerLater<ItemTagsResponse>(), answerLater<ItemTagsResponse>()];
    untagItem.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
    const person = await showLibrary(item("Aaaa", ["memory", "learning", "sleep"]));
    await open(person, "Aaaa");

    await person.click(crossOf("memory"));
    await person.click(crossOf("learning"));
    expect(untagItem).toHaveBeenCalledTimes(1);

    await first.answer([tag("learning"), tag("sleep")]);
    expect(untagItem).toHaveBeenCalledTimes(2);
    expect(tagsInView()).toEqual(["learning", "sleep"]);
    await second.answer([tag("sleep")]);

    expect(tagsInView()).toEqual(["sleep"]);
  });

  it("changes the right Item when the User has moved on, and leaves the view where it is", async () => {
    const later = answerLater<ItemTagsResponse>();
    untagItem.mockReturnValue(later.promise);
    const person = await showLibrary(item("Aaaa", ["memory"]), item("Bbbb", ["memory"]));
    await open(person, "Aaaa");
    await person.click(crossOf("memory"));
    await press(person, "Next Item");

    await later.answer([]);

    expect(screen.getByRole("dialog", { name: "Bbbb" })).toBeTruthy();
    expect(tagsInView()).toEqual(["memory"]);
    expect(cardText("Aaaa")).not.toContain("memory");
    expect(cardText("Bbbb")).toContain("memory");
  });

  it("still takes the Tag off when the view closes before the answer", async () => {
    const later = answerLater<ItemTagsResponse>();
    untagItem.mockReturnValue(later.promise);
    const person = await showLibrary(item("Aaaa", ["memory"]));
    await open(person, "Aaaa");
    await person.click(crossOf("memory"));
    await press(person, "Close");

    await later.answer([]);

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(cardText("Aaaa")).not.toContain("memory");
  });

  it("keeps the view on an Item the search no longer matches", async () => {
    untagItem.mockResolvedValue([]);
    const person = await showLibrary(item("Aaaa", ["memory"]), item("Bbbb", ["memory"]));
    await person.type(screen.getByRole("searchbox", { name: "Search your Library" }), "memory");
    await open(person, "Aaaa");

    await person.click(crossOf("memory"));

    await waitFor(() => expect(tagsInView()).toEqual([]));
    expect(screen.getByRole("dialog", { name: "Aaaa" })).toBeTruthy();
    expect(cardText("Aaaa")).toBeUndefined();
    expect(cardText("Bbbb")).toBeTruthy();
  });

  it("leaves the Tags on Library cards without controls", async () => {
    await showLibrary(item("Aaaa", ["memory"]));

    expect(cardText("Aaaa")).toContain("memory");
    expect(screen.queryByRole("button", { name: /take off/i })).toBeNull();
  });
});

describe("taking the filtered Tag off the open Item", () => {
  const filterBy = (person: Person, name: string) =>
    person.click(rail().getByRole("button", { name: new RegExp(name) }));
  const address = () => window.location.pathname + window.location.search;

  it("moves to the next Item shown, at its top and with focus on the view", async () => {
    const later = answerLater<ItemTagsResponse>();
    untagItem.mockReturnValue(later.promise);
    const next = item("Dddd", ["memory"]);
    const person = await showLibrary(
      item("Aaaa", ["memory"]),
      item("Bbbb", ["memory", "sleep"]),
      item("Cccc", ["sleep"]),
      next,
    );
    await filterBy(person, "memory");
    await open(person, "Bbbb");
    view().scrollTop = 300;
    await person.click(crossOf("memory"));
    expect(screen.getByRole("dialog", { name: "Bbbb" })).toBeTruthy();

    await later.answer([tag("sleep")]);

    expect(document.activeElement).toBe(screen.getByRole("dialog", { name: "Dddd" }));
    expect(view().scrollTop).toBe(0);
    expect(address()).toBe(`/dashboard?item=${next.id}`);
    expect(cardText("Bbbb")).toBeUndefined();
  });

  it("moves to the previous Item from the last one, and one Back still closes the view", async () => {
    untagItem.mockResolvedValue([]);
    const person = await showLibrary(
      item("Aaaa", ["memory"]),
      item("Bbbb", ["memory"]),
      item("Cccc", ["memory"]),
      item("Dddd"),
    );
    await filterBy(person, "memory");
    await open(person, "Cccc");

    await person.click(crossOf("memory"));
    expect(await screen.findByRole("dialog", { name: "Bbbb" })).toBeTruthy();

    window.history.back();
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(address()).toBe("/dashboard");
  });

  it("closes the view when no other Item has the Tag, with focus on the heading", async () => {
    untagItem.mockResolvedValue([]);
    const person = await showLibrary(item("Aaaa"), item("Bbbb", ["memory"]), item("Cccc"));
    await filterBy(person, "memory");
    await open(person, "Bbbb");

    await person.click(crossOf("memory"));

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(document.activeElement).toBe(screen.getByRole("heading", { name: "Nothing here." }));
    await waitFor(() => expect(address()).toBe("/dashboard"));
    expect(toastTexts()).toEqual([]);
  });

  it("moves only among the Items the search shows too", async () => {
    untagItem.mockResolvedValue([]);
    const person = await showLibrary(
      item("Match one", ["memory"]),
      item("Match two", ["memory"]),
      item("Other", ["memory"]),
    );
    await person.type(screen.getByRole("searchbox", { name: "Search your Library" }), "match");
    await filterBy(person, "memory");
    await open(person, "Match two");

    await person.click(crossOf("memory"));

    expect(await screen.findByRole("dialog", { name: "Match one" })).toBeTruthy();
  });

  it("stays on the Item when another Tag comes off", async () => {
    untagItem.mockResolvedValue([tag("memory")]);
    const person = await showLibrary(item("Aaaa", ["memory", "sleep"]), item("Bbbb", ["memory"]));
    await filterBy(person, "memory");
    await open(person, "Aaaa");

    await person.click(crossOf("sleep"));

    await waitFor(() => expect(tagsInView()).toEqual(["memory"]));
    expect(screen.getByRole("dialog", { name: "Aaaa" })).toBeTruthy();
  });

  it("stays on the Item when the Tag can't be taken off", async () => {
    untagItem.mockRejectedValue(new ApiError("Something broke on our side", "internal", 500));
    const person = await showLibrary(item("Aaaa", ["memory"]), item("Bbbb", ["memory"]));
    await filterBy(person, "memory");
    await open(person, "Aaaa");

    await person.click(crossOf("memory"));

    await toastsSettleTo(["Something broke on our side"]);
    expect(screen.getByRole("dialog", { name: "Aaaa" })).toBeTruthy();
    expect(tagsInView()).toEqual(["memory"]);
  });

  it.each([
    ["moved to another Item", ["Next Item", "Next Item"], "Cccc"],
    ["closed the view", ["Close"], undefined],
  ])("moves nothing when the User has %s before the answer", async (_case, buttons, nowOpen) => {
    const later = answerLater<ItemTagsResponse>();
    untagItem.mockReturnValue(later.promise);
    const person = await showLibrary(
      item("Aaaa", ["memory"]),
      item("Bbbb", ["memory"]),
      item("Cccc", ["memory"]),
    );
    await filterBy(person, "memory");
    await open(person, "Aaaa");
    await person.click(crossOf("memory"));
    for (const button of buttons) await press(person, button);

    await later.answer([]);

    const dialog = screen.queryByRole("dialog", { name: nowOpen });
    expect(Boolean(dialog)).toBe(nowOpen !== undefined);
    expect(cardText("Aaaa")).toBeUndefined();
  });

  it("takes a delete confirmation away with the Item it asks about", async () => {
    const later = answerLater<ItemTagsResponse>();
    untagItem.mockReturnValue(later.promise);
    const person = await showLibrary(item("Aaaa", ["memory"]), item("Bbbb", ["memory"]));
    await filterBy(person, "memory");
    await open(person, "Aaaa");
    await person.click(crossOf("memory"));
    await press(person, "Delete");
    expect(screen.getByRole("alertdialog")).toBeTruthy();

    await later.answer([]);

    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("dialog", { name: "Bbbb" }));
  });
});

describe("when a Tag can't be taken off", () => {
  /** An Item with two Tags, open, whose Tag "memory" fails to come off with this error. */
  async function failWith(error: Error) {
    untagItem.mockRejectedValueOnce(error);
    const person = await showLibrary(item("Aaaa", ["memory", "learning"]), item("Bbbb"));
    await open(person, "Aaaa");
    await person.click(crossOf("memory"));
    return person;
  }

  it("leaves the Tags as they were, says why, and lets the User try again", async () => {
    const person = await failWith(new ApiError("Something broke on our side", "internal", 500));

    await toastsSettleTo(["Something broke on our side"]);
    expect(errorToastTexts()).toHaveLength(1);
    expect(tagsInView()).toEqual(["memory", "learning"]);
    expect(crossOf("memory").getAttribute("aria-disabled")).toBe("false");

    untagItem.mockResolvedValue([tag("learning")]);
    await person.click(crossOf("memory"));
    await waitFor(() => expect(tagsInView()).toEqual(["learning"]));
    await toastsGone();
  });

  it.each([
    ["the request never arrives", new TypeError("Failed to fetch")],
    ["the answer isn't one of the API's", new ApiError("Failed", null, 502)],
  ])("has words of its own when %s", async (_case, error) => {
    await failWith(error);

    await toastsSettleTo([
      "We couldn't take “memory” off the Item just now. Check your connection and try again.",
    ]);
  });

  it("says the Item or Tag is no longer there on a 404", async () => {
    await failWith(new ApiError("Tag not found", "not_found", 404));

    await toastsSettleTo(["That Item or Tag is no longer there. It may have been deleted."]);
    expect(tagsInView()).toEqual(["memory", "learning"]);
  });

  it("goes to the Session gate, with no error, when the Session has ended", async () => {
    await failWith(new ApiError("Sign in", "unauthorized", 401));

    await waitFor(() => expect(session.endSession).toHaveBeenCalledTimes(1));
    expect(toastTexts()).toEqual([]);
  });

  it.each(["Close", "Next Item"])("takes the toast away with the view (%s)", async (button) => {
    const person = await failWith(new ApiError("Something broke on our side", "internal", 500));
    await toastsSettleTo(["Something broke on our side"]);

    await press(person, button);

    await toastsGone();
  });

  it("tells of each change that fails, and takes both toasts away with the view", async () => {
    untagItem
      .mockRejectedValueOnce(new ApiError("The first broke", "internal", 500))
      .mockRejectedValueOnce(new ApiError("The second broke", "internal", 500));
    const person = await showLibrary(item("Aaaa", ["memory", "learning"]));
    await open(person, "Aaaa");

    await person.click(crossOf("memory"));
    await person.click(crossOf("learning"));

    await toastsSettleTo(["The second broke", "The first broke"]);
    await press(person, "Close");
    await toastsGone();
  });

  it("replaces a change's own toast when it is tried again, and no other", async () => {
    untagItem
      .mockRejectedValueOnce(new ApiError("The first broke", "internal", 500))
      .mockRejectedValueOnce(new ApiError("The second broke", "internal", 500))
      .mockRejectedValueOnce(new ApiError("The first broke again", "internal", 500));
    const person = await showLibrary(item("Aaaa", ["memory", "learning"]));
    await open(person, "Aaaa");
    await person.click(crossOf("memory"));
    await person.click(crossOf("learning"));
    await toastsSettleTo(["The second broke", "The first broke"]);

    await person.click(crossOf("memory"));

    await toastsSettleTo(["The first broke again", "The second broke"]);
  });

  it("tells of a late failure on another Item beside this one's, until the view goes", async () => {
    const late = answerLater<ItemTagsResponse>();
    untagItem
      .mockReturnValueOnce(late.promise)
      .mockRejectedValueOnce(new ApiError("This Item broke", "internal", 500));
    const person = await showLibrary(item("Aaaa", ["memory"]), item("Bbbb", ["memory"]));
    await open(person, "Aaaa");
    await person.click(crossOf("memory"));
    await press(person, "Next Item");
    await person.click(crossOf("memory"));
    await toastsSettleTo(["This Item broke"]);

    await late.fail(new ApiError("The other Item broke", "internal", 500));

    await toastsSettleTo(["The other Item broke", "This Item broke"]);
    await press(person, "Close");
    await toastsGone();
  });

  it("still makes the Item's next change", async () => {
    const first = answerLater<ItemTagsResponse>();
    untagItem.mockReturnValueOnce(first.promise).mockResolvedValueOnce([tag("memory")]);
    const person = await showLibrary(item("Aaaa", ["memory", "learning"]));
    await open(person, "Aaaa");
    await person.click(crossOf("memory"));
    await person.click(crossOf("learning"));

    await first.fail(new ApiError("Something broke on our side", "internal", 500));

    expect(tagsInView()).toEqual(["memory"]);
    await toastsSettleTo(["Something broke on our side"]);
  });
});

describe("focus and announcements when a Tag goes", () => {
  it("moves focus to the next chip's ×, then to Add Tag after the last", async () => {
    untagItem
      .mockResolvedValueOnce([tag("memory"), tag("sleep")])
      .mockResolvedValueOnce([tag("memory")])
      .mockResolvedValueOnce([]);
    const person = await showLibrary(item("Aaaa", ["memory", "learning", "sleep"]));
    await open(person, "Aaaa");

    crossOf("learning").focus();
    await person.keyboard("{Enter}");
    await waitFor(() => expect(tagsInView()).toEqual(["memory", "sleep"]));
    expect(document.activeElement).toBe(crossOf("sleep"));

    await person.keyboard("{Enter}");
    await waitFor(() => expect(tagsInView()).toEqual(["memory"]));
    expect(document.activeElement).toBe(inView().getByRole("button", { name: "Add Tag" }));

    await person.click(crossOf("memory"));
    await waitFor(() => expect(tagsInView()).toEqual([]));
    expect(document.activeElement).toBe(inView().getByRole("button", { name: "Add Tag" }));
  });

  it("leaves focus where the User has moved it meanwhile", async () => {
    const later = answerLater<ItemTagsResponse>();
    untagItem.mockReturnValue(later.promise);
    const person = await showLibrary(item("Aaaa", ["memory", "learning"]));
    await open(person, "Aaaa");
    await person.click(crossOf("memory"));
    const close = inView().getByRole("button", { name: "Close" });
    close.focus();

    await later.answer([tag("learning")]);

    expect(document.activeElement).toBe(close);
  });

  it("keeps focus on the view when an arrow key leaves an Item from a chip's ×", async () => {
    const person = await showLibrary(item("Aaaa", ["memory"]), item("Bbbb", ["learning"]));
    await open(person, "Aaaa");
    crossOf("memory").focus();

    await person.keyboard("{ArrowRight}");

    expect(document.activeElement).toBe(screen.getByRole("dialog", { name: "Bbbb" }));
  });

  it("announces the Tag politely, once it is off", async () => {
    const later = answerLater<ItemTagsResponse>();
    untagItem.mockReturnValue(later.promise);
    const person = await showLibrary(item("Aaaa", ["memory"]));
    await open(person, "Aaaa");
    const region = announcer();
    await person.click(crossOf("memory"));
    expect(region.textContent).toBe("");

    await later.answer([]);

    expect(region.textContent).toBe("memory taken off");
  });

  it("announces it as the view moves on, each time, from a region the modal view holds", async () => {
    untagItem.mockResolvedValue([]);
    const person = await showLibrary(
      item("Aaaa", ["memory"]),
      item("Bbbb", ["memory"]),
      item("Cccc", ["memory"]),
    );
    await person.click(rail().getByRole("button", { name: /memory/ }));
    await open(person, "Aaaa");
    const region = announcer();
    // Assistive technology leaves out what is outside a modal dialog, unless the dialog owns it.
    expect(view().getAttribute("aria-owns")).toBe(region.id);
    const heard: string[] = [];
    const listener = new MutationObserver((changes) => {
      for (const { addedNodes } of changes) {
        for (const node of addedNodes) heard.push(node.textContent ?? "");
      }
    });
    listener.observe(region, { childList: true, subtree: true });

    await person.click(crossOf("memory"));
    await screen.findByRole("dialog", { name: "Bbbb" });
    await waitFor(() => expect(heard).toEqual(["memory taken off"]));

    await person.click(crossOf("memory"));
    await screen.findByRole("dialog", { name: "Cccc" });
    await waitFor(() => expect(heard).toEqual(["memory taken off", "memory taken off"]));
    expect(announcer()).toBe(region);
    listener.disconnect();
  });

  it("announces it as the view closes", async () => {
    untagItem.mockResolvedValue([]);
    const person = await showLibrary(item("Aaaa", ["memory"]), item("Bbbb"));
    await person.click(rail().getByRole("button", { name: /memory/ }));
    await open(person, "Aaaa");
    const region = announcer();

    await person.click(crossOf("memory"));

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(region.textContent).toBe("memory taken off"));
    expect(announcer()).toBe(region);
  });

  it("announces nothing for an Item the User has left", async () => {
    const later = answerLater<ItemTagsResponse>();
    untagItem.mockReturnValue(later.promise);
    const person = await showLibrary(item("Aaaa", ["memory"]), item("Bbbb", ["memory"]));
    await open(person, "Aaaa");
    await person.click(crossOf("memory"));
    await press(person, "Next Item");

    await later.answer([]);

    expect(cardText("Aaaa")).not.toContain("memory");
    expect(announcer().textContent).toBe("");
  });

  it("announces nothing when it fails", async () => {
    untagItem.mockRejectedValue(new ApiError("Something broke on our side", "internal", 500));
    const person = await showLibrary(item("Aaaa", ["memory"]));
    await open(person, "Aaaa");

    await person.click(crossOf("memory"));

    await toastsSettleTo(["Something broke on our side"]);
    expect(announcer().textContent).toBe("");
  });
});

describe("a load of the Item under way during a Tag change", () => {
  const shown = item("Aaaa", ["memory", "learning"], { status: "processing", type: null });
  /** The Item as its load finds it: Ready by now, and with the Tags it had when it was asked for. */
  const loaded = ItemDetailSchema.parse({
    ...shown,
    status: "ready",
    type: "article",
    description: "On forgetting.",
    text: "First words.",
  });

  it("doesn't bring back a Tag taken off meanwhile, but is used for the rest", async () => {
    const load = answerLater<ItemDetail>();
    fetchItem.mockReturnValue(load.promise);
    untagItem.mockResolvedValue([tag("learning")]);
    const person = await showLibrary(shown);
    await open(person, "Aaaa");
    await person.click(crossOf("memory"));
    await waitFor(() => expect(tagsInView()).toEqual(["learning"]));

    await load.answer(loaded);

    expect(tagsInView()).toEqual(["learning"]);
    expect(cardText("Aaaa")).not.toContain("memory");
    expect(inView().getByText("On forgetting.")).toBeTruthy();
    expect(inView().getByText("First words.")).toBeTruthy();
    expect(inView().queryByText("Processing")).toBeNull();
  });

  it("doesn't touch the Tags when it is answered after a change has started", async () => {
    const [load, change] = [answerLater<ItemDetail>(), answerLater<ItemTagsResponse>()];
    fetchItem.mockReturnValue(load.promise);
    untagItem.mockReturnValue(change.promise);
    const person = await showLibrary(shown);
    await open(person, "Aaaa");
    await person.click(crossOf("memory"));

    // The API had taken the Tag off by the time it answered the load, but not yet said so.
    await load.answer({ ...loaded, tags: [tag("learning")] });
    expect(tagsInView()).toEqual(["memory", "learning"]);
    expect(inView().getByText("On forgetting.")).toBeTruthy();

    await change.answer([tag("learning")]);
    expect(tagsInView()).toEqual(["learning"]);
  });

  it("doesn't bring back a Tag when it was asked for during the change", async () => {
    const [load, change] = [answerLater<ItemDetail>(), answerLater<ItemTagsResponse>()];
    untagItem.mockReturnValue(change.promise);
    const person = await showLibrary(shown);
    await open(person, "Aaaa");
    await person.click(crossOf("memory"));
    await press(person, "Close");
    // Opening it again asks for it again.
    fetchItem.mockReturnValue(load.promise);
    await open(person, "Aaaa");
    await change.answer([tag("learning")]);

    await load.answer(loaded);

    expect(tagsInView()).toEqual(["learning"]);
  });

  it("brings the Item's Tags when none has changed", async () => {
    fetchItem.mockResolvedValue({ ...loaded, tags: [tag("sleep", "ai")] });
    const person = await showLibrary(shown);

    await open(person, "Aaaa");

    await waitFor(() => expect(tagsInView()).toEqual(["sleep"]));
  });
});
