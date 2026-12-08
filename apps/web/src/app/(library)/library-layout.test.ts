import { describe, expect, it } from "vitest";
import { ItemCardSchema } from "@resonory/shared/schemas/items";
import { estimateHeight } from "./library-layout";

const item = (over: Record<string, unknown>) =>
  ItemCardSchema.parse({
    id: "0f8fad5b-d9cb-469f-a165-70867728950e",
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

describe("estimateHeight", () => {
  it("makes a Failed Item with a long message taller than one with a short one", () => {
    const short = item({ status: "failed", failureMessage: "Couldn't read it" });
    const long = item({
      status: "failed",
      failureMessage: "This page asked for a sign-in, so Resonory could not read it. ".repeat(3),
    });

    expect(estimateHeight(long, 280)).toBeGreaterThan(estimateHeight(short, 280));
  });

  it("counts wide characters as double, so a CJK title takes more lines than a Latin one as long", () => {
    const latin = item({ title: "a".repeat(30) });
    const cjk = item({ title: "東".repeat(30) });

    expect(estimateHeight(cjk, 280)).toBeGreaterThan(estimateHeight(latin, 280));
  });

  it("counts an untitled Item's address as one line, however long", () => {
    const short = item({ title: null });
    const long = item({ title: null, sourceUrl: `https://example.com/${"a".repeat(200)}` });

    expect(estimateHeight(long, 280)).toBe(estimateHeight(short, 280));
  });
});
