import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  ItemDetailSchema,
  ListItemsResponseSchema,
  type ItemDetail,
  type ItemTagsResponse,
} from "@resonory/shared/schemas/items";
import { Toaster } from "@/test/toasts";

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
});
