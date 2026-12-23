import { describe, expect, it } from "vitest";
import { GetItemParamsSchema, ItemCardSchema, ItemDetailSchema } from "./index";

const card = {
  id: "7f1c2b9e-1a2b-4c3d-8e9f-0a1b2c3d4e5f",
  sourceUrl: "https://example.com/article",
  type: "article",
  status: "ready",
  title: "How spaced repetition works",
  description: "A short primer on memory.",
  thumbnailUrl: null,
  failureMessage: null,
  createdAt: "2026-04-01T00:00:00.000Z",
  tags: [{ id: "tag-1", name: "memory", source: "ai" }],
};

describe("GetItemParamsSchema", () => {
  it("accepts an Item id that's a uuid", () => {
    expect(GetItemParamsSchema.parse({ itemId: card.id })).toEqual({ itemId: card.id });
  });

  it("rejects an Item id that isn't a uuid", () => {
    expect(GetItemParamsSchema.safeParse({ itemId: "item-1" }).success).toBe(false);
  });
});

describe("ItemDetailSchema", () => {
  it.each(["First paragraph.\n\nSecond paragraph.", null])(
    "accepts an Item card with its Text (%j)",
    (text) => {
      expect(ItemDetailSchema.parse({ ...card, text })).toEqual({ ...card, text });
    },
  );

  it("rejects a card that doesn't say whether the Item has Text", () => {
    expect(ItemDetailSchema.safeParse(card).success).toBe(false);
  });

  it("leaves the Item card without Text", () => {
    expect(ItemCardSchema.parse({ ...card, text: "Secret words" })).toEqual(card);
  });
});
