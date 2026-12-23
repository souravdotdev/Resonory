import { ItemDetailSchema } from "@resonory/shared/schemas/items";
import { describe, expect, it } from "vitest";
import type { ItemCardOutput } from "@/application/dto/items/ItemCardOutput";
import { toItemDetailOutput } from "@/application/dto/items/ItemDetailOutput";

const card: ItemCardOutput = {
  id: "0f8fad5b-d9cb-469f-a165-70867728950e",
  sourceUrl: "https://example.com/post",
  type: "article",
  status: "ready",
  title: "How spaced repetition works",
  description: "A short primer on memory.",
  thumbnailUrl: "https://cdn.example.com/signed/t.webp?sig=fake",
  failureMessage: null,
  createdAt: "2026-04-01T00:00:00.000Z",
  tags: [{ id: "7c9e6679-7425-40de-944b-e07fc1f90ae7", name: "memory", source: "ai" }],
};

describe("toItemDetailOutput", () => {
  it.each([
    ["the Item's Text", "Spaced repetition is a learning technique..."],
    ["null for an Item with no Text", null],
  ])("adds %s to the card and nothing else, in the shape the API promises", (_, text) => {
    const detail = toItemDetailOutput({ extractedText: text }, card);

    expect(detail).toEqual({ ...card, text });
    expect(ItemDetailSchema.parse(detail)).toEqual(detail);
  });
});
