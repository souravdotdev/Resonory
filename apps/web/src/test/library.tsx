import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect } from "vitest";
import { LibraryItems } from "@/app/(library)/library-items";
import { Toaster } from "./toasts";

// What the tests of the Item view's Tags share. The mocks of the API client and the Session gate stay in each
// test file: Vitest lifts them above the file's imports, so the Library drawn here gets them too.

export const tag = (name: string, source: "ai" | "user" = "user") => ({
  id: `tag-${name}`,
  name,
  source,
});

export const item = (title: string, tags: string[] = [], over: Record<string, unknown> = {}) => ({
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
export type TestItem = ReturnType<typeof item>;

/** An answer the test gives when it chooses. */
export function answerLater<T>() {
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

export type Person = ReturnType<typeof userEvent.setup>;

/** Draws the Library and waits for the Items its mocked API client answers with. */
export async function renderLibrary(): Promise<Person> {
  render(
    <>
      <LibraryItems />
      <Toaster />
    </>,
  );
  await screen.findByRole("status");
  return userEvent.setup();
}

export const open = (person: Person, title: string) =>
  person.click(screen.getByRole("link", { name: title }));
export const view = () => screen.getByRole("dialog");
export const inView = () => within(view());
export const crossOf = (name: string) => inView().getByRole("button", { name: `Take off ${name}` });
export const press = (person: Person, button: string) =>
  person.click(inView().getByRole("button", { name: button }));

/** What an Item's card says, Tags included. The card is behind the view, so it is found by its text. */
export const cardText = (title: string) =>
  [...document.querySelectorAll("article")].find((card) => card.textContent?.includes(title))
    ?.textContent;

/** The one live region that says what has become of a Tag change. The heading's count is another, a `status`. */
export const announcer = () => {
  const regions = document.querySelectorAll('[aria-live="polite"].sr-only');
  expect(regions).toHaveLength(1);
  return regions[0]!;
};
