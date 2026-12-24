import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  ItemDetailSchema,
  ListItemsResponseSchema,
  type ItemDetail,
  type ItemTagsResponse,
  type ListTagsResponse,
} from "@resonory/shared/schemas/items";
import { Toaster, errorToastTexts, toastTexts, toastsGone, toastsSettleTo } from "@/test/toasts";

// One stable value, as the gate's context gives: the Library loads again when it changes.
const session = { endSession: vi.fn(), user: { id: "7f1c2b9e-1a2b-4c3d-8e9f-0a1b2c3d4e5f" } };
vi.mock("../session-gate", () => ({ useSession: () => session }));

// The API client is the boundary. `ApiError` stays real so the page reads the same errors as the app.
const fetchItems = vi.fn();
const fetchItem = vi.fn<(itemId: string) => Promise<ItemDetail>>();
const fetchTags = vi.fn<() => Promise<ListTagsResponse>>();
const tagItem = vi.fn<(itemId: string, name: string) => Promise<ItemTagsResponse>>();
const untagItem = vi.fn<(itemId: string, tagId: string) => Promise<ItemTagsResponse>>();
vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  fetchItems: () => fetchItems(),
  fetchItem: (itemId: string) => fetchItem(itemId),
  fetchTags: () => fetchTags(),
  tagItem: (itemId: string, name: string) => tagItem(itemId, name),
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

/** Each Item's Tags as the API has them. */
const onItems = new Map<string, ItemTagsResponse>();

/** The User's Tags as the API lists them. */
const listed = (...names: string[]) => names.map((name) => ({ id: `tag-${name}`, name }));

async function showLibrary(...items: TestItem[]) {
  onItems.clear();
  for (const { id, tags } of items) onItems.set(id, tags);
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
const addTag = () => inView().getByRole("button", { name: "Add Tag" });
const field = () => screen.getByRole<HTMLInputElement>("combobox", { name: "Add a Tag" });
const noField = () => expect(screen.queryByRole("combobox")).toBeNull();
/** What the field offers, in order. */
const offered = () => screen.queryAllByRole("option").map((option) => option.textContent);
/** The row Enter would add: the one the field says is active. */
const highlighted = () => {
  const id = field().getAttribute("aria-activedescendant");
  return id ? document.getElementById(id)?.textContent : undefined;
};
const option = (name: string) => screen.getByRole("option", { name });
/** Opens the field on the open Item and waits for the User's Tags. */
async function openField(person: Person) {
  await person.click(addTag());
  await waitFor(() => expect(offered().length).toBeGreaterThan(0));
}
const announcer = () => document.querySelector('[aria-live="polite"].sr-only')!;
const announced = () => announcer().textContent;
const crossOf = (name: string) => inView().getByRole("button", { name: `Take off ${name}` });
const press = (person: Person, button: string) =>
  person.click(inView().getByRole("button", { name: button }));

/**
 * The Tag names on the open Item, in order. Found by their markup: while the field's list is open, Base UI
 * hides the rest of the view from assistive technology, and so from queries by role.
 */
const tagsInView = () =>
  [...view().querySelectorAll('ul[aria-label="Tags"] > li')].map((chip) => chip.textContent);
/** What an Item's card says, Tags included. The card is behind the view, so it is found by its text. */
const cardText = (title: string) =>
  [...document.querySelectorAll("article")].find((card) => card.textContent?.includes(title))
    ?.textContent;
const rail = () => within(document.querySelector<HTMLElement>('aside[aria-label="Tags"]')!);

beforeEach(() => {
  session.endSession.mockReset();
  fetchItems.mockReset();
  // An Item's own load has tests below; elsewhere it never arrives.
  fetchItem.mockReset().mockReturnValue(new Promise(() => {}));
  fetchTags.mockReset().mockResolvedValue(listed("memory", "machine-learning", "sleep"));
  // As the API does it: the Tag goes last, by the name it makes of what was typed.
  tagItem.mockReset().mockImplementation(async (itemId, name) => {
    const tags = [...(onItems.get(itemId) ?? []), tag(name.toLowerCase().replaceAll(" ", "-"))];
    onItems.set(itemId, tags);
    return tags;
  });
  untagItem.mockReset();
  window.history.pushState(null, "", "/dashboard");
});

describe("what the Tag field offers", () => {
  it.each([
    ["Processing", { status: "processing", type: null }],
    ["Ready", {}],
    ["Failed", { status: "failed", failureMessage: "Couldn't read this page" }],
  ])("opens from Add Tag on a %s Item with no Tags", async (_status, over) => {
    const person = await showLibrary(item("Aaaa", [], over));
    await open(person, "Aaaa");
    expect(fetchTags).not.toHaveBeenCalled();

    await openField(person);

    expect(document.activeElement).toBe(field());
    expect(offered()).toEqual(["memory", "machine-learning", "sleep"]);
  });

  it("leaves out the Tags on the Item and keeps the API's order", async () => {
    const person = await showLibrary(item("Aaaa", ["machine-learning"]));
    await open(person, "Aaaa");

    await openField(person);

    expect(offered()).toEqual(["memory", "sleep"]);
  });

  it("narrows to the Tags with the typed text anywhere in their names", async () => {
    const person = await showLibrary(item("Aaaa"));
    await open(person, "Aaaa");
    await openField(person);

    await person.type(field(), "LEARN");
    expect(offered()).toEqual(["machine-learning", "Create “learn”"]);

    await person.clear(field());
    await person.type(field(), "Machine Learning");
    expect(offered()).toEqual(["machine-learning"]);
  });

  it("offers to create a new name as it will be written, but not a blank one", async () => {
    const person = await showLibrary(item("Aaaa"));
    await open(person, "Aaaa");
    await openField(person);

    await person.type(field(), "  Deep  Work ");
    expect(offered()).toEqual(["Create “deep-work”"]);

    await person.clear(field());
    await person.type(field(), "   ");
    expect(offered()).toEqual(["memory", "machine-learning", "sleep"]);
  });

  it("says a typed name is already on the Item instead of offering to create it", async () => {
    const person = await showLibrary(item("Aaaa", ["deep-work"]));
    await open(person, "Aaaa");
    await openField(person);

    await person.type(field(), "Deep Work{Enter}");

    expect(offered()).toEqual([]);
    expect(screen.getByText("“deep-work” is already on this Item.")).toBeTruthy();
    expect(tagItem).not.toHaveBeenCalled();
    expect(field().value).toBe("Deep Work");
  });

  it("still adds a typed name when the User's Tags fail to load", async () => {
    fetchTags.mockRejectedValue(new TypeError("Failed to fetch"));
    const person = await showLibrary(item("Aaaa"));
    await open(person, "Aaaa");

    await person.click(addTag());

    await toastsSettleTo([
      "We couldn't load your Tags just now. You can still add one by typing its name.",
    ]);
    await person.type(field(), "deep work{Enter}");
    await waitFor(() => expect(tagsInView()).toEqual(["deep-work"]));
  });

  it("goes to the Session gate when the Session has ended", async () => {
    fetchTags.mockRejectedValue(new ApiError("Sign in", "unauthorized", 401));
    const person = await showLibrary(item("Aaaa"));
    await open(person, "Aaaa");

    await person.click(addTag());

    await waitFor(() => expect(session.endSession).toHaveBeenCalledTimes(1));
    expect(toastTexts()).toEqual([]);
  });
});

describe("adding a Tag in the Item view", () => {
  it("adds a picked Tag once the API confirms, then clears the field and keeps its focus", async () => {
    const later = answerLater<ItemTagsResponse>();
    tagItem.mockReturnValueOnce(later.promise);
    const opened = item("Aaaa", ["learning"]);
    const person = await showLibrary(opened, item("Bbbb", ["memory"]));
    await open(person, "Aaaa");
    await openField(person);
    await person.type(field(), "mem");

    await person.click(option("memory"));
    // Pressed again on its way, it isn't asked for twice.
    await person.click(option("memory"));

    expect(tagItem).toHaveBeenCalledExactlyOnceWith(opened.id, "memory");
    expect(tagsInView()).toEqual(["learning"]);
    expect(field().value).toBe("mem");
    expect(announced()).toBe("");

    await later.answer([tag("learning"), tag("memory")]);

    expect(tagsInView()).toEqual(["learning", "memory"]);
    expect(field().value).toBe("");
    expect(document.activeElement).toBe(field());
    expect(offered()).toEqual(["machine-learning", "sleep"]);
    expect(announced()).toBe("memory added");
    expect(cardText("Aaaa")).toContain("memory");
    expect(rail().getByRole("button", { name: /memory/, hidden: true }).textContent).toContain("2");
  });

  it("creates a Tag from what was typed", async () => {
    const opened = item("Aaaa");
    const person = await showLibrary(opened);
    await open(person, "Aaaa");
    await openField(person);
    await person.type(field(), "Deep Work");

    await person.click(option("Create “deep-work”"));

    await waitFor(() => expect(tagsInView()).toEqual(["deep-work"]));
    expect(tagItem).toHaveBeenCalledExactlyOnceWith(opened.id, "Deep Work");
    expect(announced()).toBe("deep-work added");
    // The open field hides the rest of the page from assistive technology, but not this.
    expect(announcer().closest('[aria-hidden="true"]')).toBeNull();
  });

  it("holds on to several Tags added in a row", async () => {
    const [first, second] = [answerLater<ItemTagsResponse>(), answerLater<ItemTagsResponse>()];
    tagItem.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
    const person = await showLibrary(item("Aaaa"));
    await open(person, "Aaaa");
    await openField(person);

    await person.click(option("memory"));
    await person.click(option("sleep"));
    expect(tagItem).toHaveBeenCalledTimes(1);
    await first.answer([tag("memory")]);
    expect(tagItem).toHaveBeenCalledTimes(2);
    await second.answer([tag("memory"), tag("sleep")]);

    expect(tagsInView()).toEqual(["memory", "sleep"]);
    expect(cardText("Aaaa")).toContain("sleep");
  });

  it("leaves what the User typed since the Tag was asked for", async () => {
    const later = answerLater<ItemTagsResponse>();
    tagItem.mockReturnValueOnce(later.promise);
    const person = await showLibrary(item("Aaaa"));
    await open(person, "Aaaa");
    await openField(person);
    await person.type(field(), "deep{Enter}er");

    await later.answer([tag("deep")]);

    expect(tagsInView()).toEqual(["deep"]);
    expect(field().value).toBe("deeper");
  });

  it("leaves the text and the row the User has picked since the Tag was asked for", async () => {
    const later = answerLater<ItemTagsResponse>();
    tagItem.mockReturnValueOnce(later.promise);
    const opened = item("Aaaa");
    const person = await showLibrary(opened);
    await open(person, "Aaaa");
    await openField(person);
    await person.type(field(), "foo{Enter}");
    await person.clear(field());
    await person.type(field(), "ma{ArrowDown}");
    expect(highlighted()).toBe("machine-learning");

    await later.answer([tag("foo")]);

    expect(field().value).toBe("ma");
    expect(highlighted()).toBe("machine-learning");
    await person.keyboard("{Enter}");
    expect(tagItem).toHaveBeenLastCalledWith(opened.id, "machine-learning");
  });

  it("keeps text typed again since, though it is the same", async () => {
    const later = answerLater<ItemTagsResponse>();
    tagItem.mockReturnValueOnce(later.promise);
    const person = await showLibrary(item("Aaaa"));
    await open(person, "Aaaa");
    await openField(person);
    await person.type(field(), "deep{Enter}er{Backspace}{Backspace}");

    await later.answer([tag("deep")]);

    expect(field().value).toBe("deep");
  });

  it("keeps the picked row on its Tag when the answer changes the rows above it", async () => {
    const later = answerLater<ItemTagsResponse>();
    tagItem.mockReturnValueOnce(later.promise);
    const opened = item("Aaaa");
    const person = await showLibrary(opened);
    await open(person, "Aaaa");
    await openField(person);
    await person.keyboard("{ArrowDown}{Enter}{ArrowDown}");
    expect(highlighted()).toBe("machine-learning");

    await later.answer([tag("memory")]);

    expect(offered()).toEqual(["machine-learning", "sleep"]);
    expect(highlighted()).toBe("machine-learning");
    await person.keyboard("{Enter}");
    expect(tagItem).toHaveBeenLastCalledWith(opened.id, "machine-learning");
  });

  it("keeps the picked row on its Tag when the text it was picked with was the one asked for", async () => {
    const later = answerLater<ItemTagsResponse>();
    tagItem.mockReturnValueOnce(later.promise);
    const opened = item("Aaaa");
    const person = await showLibrary(opened);
    await open(person, "Aaaa");
    await openField(person);
    await person.type(field(), "ee{Enter}{ArrowDown}");
    expect(highlighted()).toBe("sleep");

    await later.answer([tag("ee")]);

    expect(highlighted()).toBe("sleep");
    await person.keyboard("{Enter}");
    expect(tagItem).toHaveBeenLastCalledWith(opened.id, "sleep");
    await waitFor(() => expect(field().value).toBe(""));
  });

  it("picks no other row when the picked Tag arrives on the Item by itself", async () => {
    const load = answerLater<ItemDetail>();
    fetchItem.mockReturnValue(load.promise);
    const opened = item("Aaaa");
    const person = await showLibrary(opened);
    await open(person, "Aaaa");
    await openField(person);
    await person.keyboard("{ArrowDown}");
    expect(highlighted()).toBe("memory");

    await load.answer(
      ItemDetailSchema.parse({ ...opened, tags: [tag("memory", "ai")], text: null }),
    );

    expect(offered()).toEqual(["machine-learning", "sleep"]);
    expect(highlighted()).toBeUndefined();
    await person.keyboard("{Enter}");
    expect(tagItem).not.toHaveBeenCalled();
  });

  it("keeps an Untagged Item open after its first Tag, with Next going to the one after", async () => {
    const person = await showLibrary(
      item("Aaaa"),
      item("Bbbb"),
      item("Cccc", ["sleep"]),
      item("Dddd"),
    );
    await person.click(rail().getByRole("button", { name: /Untagged/ }));
    await open(person, "Bbbb");
    await openField(person);

    await person.click(option("memory"));

    await waitFor(() => expect(tagsInView()).toEqual(["memory"]));
    expect(cardText("Bbbb")).toBeUndefined();
    expect(field()).toBeTruthy();
    await person.keyboard("{Escape}");
    await press(person, "Next Item");
    expect(screen.getByRole("dialog", { name: "Dddd" })).toBeTruthy();
  });

  it("drops half-typed text on another Item, and still adds to the one it was asked for", async () => {
    const later = answerLater<ItemTagsResponse>();
    tagItem.mockReturnValueOnce(later.promise);
    const person = await showLibrary(item("Aaaa"), item("Bbbb"));
    await open(person, "Aaaa");
    await openField(person);
    await person.type(field(), "deep{Enter}er");

    await person.click(inView().getByRole("button", { name: "Next Item", hidden: true }));
    await later.answer([tag("deep")]);

    expect(screen.getByRole("dialog", { name: "Bbbb" })).toBeTruthy();
    expect(tagsInView()).toEqual([]);
    expect(cardText("Aaaa")).toContain("deep");
    await openField(person);
    expect(field().value).toBe("");
  });
});

describe("when a Tag can't be added", () => {
  /** An open Item with "deep work" typed in its field and asked for, which fails with this error. */
  async function failWith(error: Error) {
    tagItem.mockRejectedValueOnce(error);
    const person = await showLibrary(item("Aaaa", ["learning"]), item("Bbbb"));
    await open(person, "Aaaa");
    await openField(person);
    await person.type(field(), "deep work{Enter}");
    return person;
  }

  it.each([
    ["a Tag limit", new ApiError("An Item can have 20 Tags", "item_tag_limit", 409)],
    ["an unusable name", new ApiError("Use letters and numbers", "validation_failed", 400)],
  ])("keeps the typed text and gives the API's reason for %s", async (_case, error) => {
    const person = await failWith(error);

    await toastsSettleTo([error.message]);
    expect(errorToastTexts()).toHaveLength(1);
    expect(field().value).toBe("deep work");
    expect(tagsInView()).toEqual(["learning"]);
    expect(announced()).toBe("");

    await person.keyboard("{Enter}");
    await waitFor(() => expect(tagsInView()).toEqual(["learning", "deep-work"]));
    await toastsGone();
  });

  it("has words of its own when the request never arrives", async () => {
    await failWith(new TypeError("Failed to fetch"));

    await toastsSettleTo([
      "We couldn't add “deep-work” to the Item just now. Check your connection and try again.",
    ]);
  });

  it("keeps the typed text while the User closes the toast", async () => {
    const person = await failWith(new ApiError("An Item can have 20 Tags", "item_tag_limit", 409));
    await toastsSettleTo(["An Item can have 20 Tags"]);

    await person.click(screen.getByRole("button", { name: "Close toast" }));

    await toastsGone();
    expect(field().value).toBe("deep work");
    await waitFor(() => expect(document.activeElement).toBe(field()));
  });

  it("goes to the Session gate, with no error, when the Session has ended", async () => {
    await failWith(new ApiError("Sign in", "unauthorized", 401));

    await waitFor(() => expect(session.endSession).toHaveBeenCalledTimes(1));
    expect(toastTexts()).toEqual([]);
  });
});

describe("the Tag field from the keyboard", () => {
  it("opens, picks, creates and closes without a mouse", async () => {
    const person = await showLibrary(item("Aaaa"));
    await open(person, "Aaaa");
    addTag().focus();
    await person.keyboard("{Enter}");
    await waitFor(() => expect(offered()).toHaveLength(3));

    await person.keyboard("{ArrowDown}{ArrowDown}{Enter}");
    await waitFor(() => expect(tagsInView()).toEqual(["machine-learning"]));

    // Nothing is highlighted any more, so another Enter can't add a Tag the User didn't choose.
    await person.keyboard("{Enter}");
    expect(tagItem).toHaveBeenCalledTimes(1);

    await person.keyboard("deep work{ArrowDown}{Enter}");
    await waitFor(() => expect(tagsInView()).toEqual(["machine-learning", "deep-work"]));
  });

  it("adds what was typed on Enter, not a Tag that only contains it", async () => {
    const person = await showLibrary(item("Aaaa"));
    await open(person, "Aaaa");
    await openField(person);

    await person.type(field(), "machine{Enter}");

    await waitFor(() => expect(tagsInView()).toEqual(["machine"]));
  });

  it("closes only the field on Escape, and the view on the next one", async () => {
    const person = await showLibrary(item("Aaaa"));
    await open(person, "Aaaa");
    await openField(person);
    await person.type(field(), "mem");

    await person.keyboard("{Escape}");
    noField();
    expect(offered()).toEqual([]);
    expect(document.activeElement).toBe(addTag());

    await person.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("closes only the field on a press elsewhere in the view", async () => {
    const person = await showLibrary(item("Aaaa"));
    await open(person, "Aaaa");
    await openField(person);

    await person.click(view().querySelector("h2")!);

    noField();
    expect(screen.getByRole("dialog", { name: "Aaaa" })).toBeTruthy();
  });

  it("closes only the field on a press on the Scrim, and the view on the next one", async () => {
    const person = await showLibrary(item("Aaaa"));
    await open(person, "Aaaa");
    await openField(person);
    const scrim = view().parentElement!;

    await person.click(scrim);
    noField();
    expect(document.activeElement).toBe(screen.getByRole("dialog", { name: "Aaaa" }));

    await person.click(scrim);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("closes only the field on a touch of the Scrim", async () => {
    const person = await showLibrary(item("Aaaa"));
    await open(person, "Aaaa");
    await openField(person);

    await person.pointer({ keys: "[TouchA]", target: view().parentElement! });

    noField();
    expect(screen.getByRole("dialog", { name: "Aaaa" })).toBeTruthy();
  });

  it("closes when Tab leaves it, for the next stop in the view", async () => {
    const person = await showLibrary(item("Aaaa", ["memory"]));
    await open(person, "Aaaa");
    await openField(person);

    await person.tab({ shift: true });

    await waitFor(noField);
    expect(document.activeElement).toBe(crossOf("memory"));
  });

  it("leaves Enter and Escape to an input method that is composing", async () => {
    const person = await showLibrary(item("Aaaa"));
    await open(person, "Aaaa");
    await openField(person);
    await person.type(field(), "にほ");

    fireEvent.keyDown(field(), { key: "Enter", isComposing: true });
    fireEvent.keyDown(field(), { key: "Escape", isComposing: true });

    expect(tagItem).not.toHaveBeenCalled();
    expect(field().value).toBe("にほ");
    expect(screen.getByRole("dialog", { name: "Aaaa" })).toBeTruthy();
  });

  it("adds one Tag for a held Enter", async () => {
    const person = await showLibrary(item("Aaaa"));
    await open(person, "Aaaa");
    await openField(person);

    await person.keyboard("{ArrowDown}{Enter>8/}");

    await waitFor(() => expect(tagsInView()).toEqual(["memory"]));
    expect(tagItem).toHaveBeenCalledTimes(1);
  });

  it("goes to Add Tag after the last Tag is taken off", async () => {
    untagItem.mockResolvedValue([]);
    const person = await showLibrary(item("Aaaa", ["memory"]));
    await open(person, "Aaaa");

    await person.click(crossOf("memory"));

    await waitFor(() => expect(tagsInView()).toEqual([]));
    expect(document.activeElement).toBe(addTag());
  });

  it("moves the cursor with the arrow keys, not the view", async () => {
    const person = await showLibrary(item("Aaaa"), item("Bbbb"), item("Cccc"));
    await open(person, "Bbbb");
    await openField(person);

    await person.type(field(), "ab{ArrowLeft}c{ArrowRight}d");

    expect(field().value).toBe("acbd");
    expect(screen.getByRole("dialog", { name: "Bbbb" })).toBeTruthy();
  });
});
