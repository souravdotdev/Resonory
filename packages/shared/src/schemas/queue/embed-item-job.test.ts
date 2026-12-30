import { describe, expect, it } from "vitest";
import { EMBED_ITEM_JOB, EmbedItemJobSchema, ITEM_EMBEDDING_QUEUE } from "./index";

const job = {
  itemId: "3b241101-e2bb-4255-8caf-4136c566a962",
  userId: "7f1c2b9e-1a2b-4c3d-8e9f-0a1b2c3d4e5f",
};

describe("the Item embedding queue", () => {
  it("is named item-embedding", () => {
    expect(ITEM_EMBEDDING_QUEUE).toBe("item-embedding");
  });
});

describe("the Embed Item job", () => {
  it("is named embed-item", () => {
    expect(EMBED_ITEM_JOB).toBe("embed-item");
  });
});

describe("EmbedItemJobSchema", () => {
  it("accepts the Item's id and its User's id", () => {
    expect(EmbedItemJobSchema.parse(job)).toEqual(job);
  });

  it.each(["itemId", "userId"] as const)("refuses a %s that isn't a UUID", (field) => {
    expect(EmbedItemJobSchema.safeParse({ ...job, [field]: "item-1" }).success).toBe(false);
  });

  it.each(["itemId", "userId"] as const)("refuses a job without %s", (field) => {
    const { [field]: _missing, ...rest } = job;

    expect(EmbedItemJobSchema.safeParse(rest).success).toBe(false);
  });

  it("carries only ids: an Item's words are dropped", () => {
    expect(EmbedItemJobSchema.parse({ ...job, title: "Agile", html: "<html></html>" })).toEqual(
      job,
    );
  });
});
