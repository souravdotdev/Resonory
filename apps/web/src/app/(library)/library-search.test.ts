import { describe, expect, it } from "vitest";
import { ItemCardSchema } from "@resonory/shared/schemas/items";
import { matchesQuery } from "./library-search";

const item = (sourceUrl: string) =>
  ItemCardSchema.parse({
    id: "0f8fad5b-d9cb-469f-a165-70867728950e",
    type: "article",
    status: "ready",
    sourceUrl,
    title: "A title",
    description: null,
    thumbnailUrl: null,
    failureMessage: null,
    tags: [],
    createdAt: "2026-03-15T12:00:00.000Z",
  });

describe("searching an Item's address", () => {
  const repo = item("https://www.github.com/someone/resonory?tab=readme#top");

  it.each(["github", "resonory", "someone"])("finds it by the name or path word %s", (word) => {
    expect(matchesQuery(repo, word)).toBe(true);
  });

  it.each(["http", "https", "www", "com", "readme", "top"])(
    "doesn't find it by %s, from the scheme, www, ending, query or fragment",
    (word) => {
      expect(matchesQuery(repo, word)).toBe(false);
    },
  );

  it.each(["github.com", "https://github.com/someone", "www.github.com"])(
    "finds it by the typed or pasted address %s",
    (word) => {
      expect(matchesQuery(repo, word)).toBe(true);
    },
  );

  it.each(["www.", "https://www.", "http://www."])(
    "doesn't find it by %s, which leaves no address to match",
    (word) => {
      expect(matchesQuery(item("https://example.org/a"), word)).toBe(false);
    },
  );

  it.each([
    ["an encoded space", "https://example.com/my%20notes"],
    ["an encoded non-Latin path", "https://example.com/%E6%9D%B1%E4%BA%AC"],
    ["a fragment", "https://example.com/guide#section"],
    ["no dot in its host", "http://localhost:3000/a%20b"],
  ])("finds an Item by its own pasted address with %s", (_, sourceUrl) => {
    expect(matchesQuery(item(sourceUrl), sourceUrl)).toBe(true);
  });

  it("leaves out a two-part ending", () => {
    const news = item("https://bbc.co.uk/news");

    expect(matchesQuery(news, "bbc")).toBe(true);
    expect(matchesQuery(news, "co")).toBe(false);
    expect(matchesQuery(news, "uk")).toBe(false);
  });

  it("reads a path in another script", () => {
    expect(matchesQuery(item("https://example.com/%E6%9D%B1%E4%BA%AC"), "東京")).toBe(true);
  });
});
