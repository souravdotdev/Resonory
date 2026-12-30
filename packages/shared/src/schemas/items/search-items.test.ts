import { describe, expect, it } from "vitest";
import { SearchItemsResponseSchema, SearchItemsSchema } from "./index";

describe("SearchItemsSchema", () => {
  it("trims the query", () => {
    expect(SearchItemsSchema.parse({ query: "  agile teams \n" })).toEqual({
      query: "agile teams",
    });
  });

  it.each([
    ["1 character", "a"],
    ["200 characters", "a".repeat(200)],
    ["200 characters once trimmed", ` ${"a".repeat(200)} `],
  ])("accepts a query of %s", (_case, query) => {
    expect(SearchItemsSchema.safeParse({ query }).success).toBe(true);
  });

  it.each([
    ["no query", {}],
    ["an empty query", { query: "" }],
    ["a blank query", { query: "   " }],
    ["a query over 200 characters", { query: "a".repeat(201) }],
    ["a query that isn't text", { query: 5 }],
  ])("rejects %s", (_case, body) => {
    expect(SearchItemsSchema.safeParse(body).success).toBe(false);
  });
});

describe("SearchItemsResponseSchema", () => {
  it("accepts Item ids in order, or none", () => {
    expect(SearchItemsResponseSchema.parse({ itemIds: ["b", "a"] })).toEqual({
      itemIds: ["b", "a"],
    });
    expect(SearchItemsResponseSchema.parse({ itemIds: [] })).toEqual({ itemIds: [] });
  });
});
