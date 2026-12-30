import "reflect-metadata";
import { describe, expect, it, vi } from "vitest";
import { EmbedItemUseCase } from "@/application/use-cases/items/EmbedItemUseCase";
import type { Embedding } from "@/domain/entities/Embedding";
import type { EmbeddableItem, ItemRef } from "@/domain/entities/Item";
import type { IEmbedder } from "@/domain/providers/IEmbedder";
import type { IEmbeddingRepository } from "@/domain/repositories/IEmbeddingRepository";
import type { IItemRepository } from "@/domain/repositories/IItemRepository";

const USER_ID = "7f1c2b9e-1a2b-4c3d-8e9f-0a1b2c3d4e5f";
const OTHER_USER_ID = "0b6a1f7e-2c3d-4e5f-8a9b-1c2d3e4f5a6b";
const ITEM_ID = "00000000-0000-4000-8000-000000000001";
const REF = { itemId: ITEM_ID, userId: USER_ID };

const ARTICLE: EmbeddableItem = {
  title: "Sprint retrospectives that work",
  description: "How a team learns from its last two weeks.",
  text: null,
};

// One Ready Item of USER_ID's and the Embeddings stored for it. Deleting the Item takes them with it.
function libraryHolding(item: EmbeddableItem | null = ARTICLE, stored: Embedding[] = []) {
  const state = { item, stored };
  const has = ({ itemId, userId }: ItemRef) =>
    state.item !== null && itemId === ITEM_ID && userId === USER_ID;
  const items = {
    findById: vi.fn(async () => null),
    findTaggable: vi.fn(async () => null),
    findEmbeddable: vi.fn(async (ref: ItemRef) => (has(ref) ? { ...state.item! } : null)),
    markReady: vi.fn(async () => true),
    markFailed: vi.fn(async () => {}),
    findProcessingBefore: vi.fn(async () => []),
    markFailedIfProcessing: vi.fn(async () => false),
  } satisfies IItemRepository;
  const embeddings = {
    replaceForItem: vi.fn(async (ref: ItemRef, replacements: Embedding[]) => {
      if (!has(ref)) return false;
      state.stored = replacements;
      return true;
    }),
  } satisfies IEmbeddingRepository;
  const deleteItem = () => Object.assign(state, { item: null, stored: [] });
  return { items, embeddings, state, deleteItem };
}

// Answers each text with a vector telling its length, so a test can see which text a vector is for.
function embedderRecording() {
  return {
    embed: vi.fn(async (texts: string[]) => texts.map((text) => [text.length])),
  } satisfies IEmbedder;
}

describe("EmbedItemUseCase", () => {
  it("stores one Embedding, at position 0, of the Item's title and description together", async () => {
    const { items, embeddings, state } = libraryHolding();
    const embedder = embedderRecording();

    const result = await new EmbedItemUseCase(items, embeddings, embedder).execute(REF);

    const text = "Sprint retrospectives that work\n\nHow a team learns from its last two weeks.";
    expect(embedder.embed).toHaveBeenCalledExactlyOnceWith([text]);
    expect(state.stored).toEqual([{ position: 0, vector: [75] }]);
    expect(result).toEqual({ outcome: "embedded", embeddings: 1 });
  });

  it.each([
    ["title", { title: "Agile", description: null, text: null }, "Agile"],
    ["description", { title: null, description: "Two-week plans.", text: null }, "Two-week plans."],
    [
      "title when the description is blank",
      { title: " Agile ", description: "  ", text: null },
      "Agile",
    ],
  ])("embeds an Item with only a %s from that", async (_case, item, text) => {
    const { items, embeddings } = libraryHolding(item);
    const embedder = embedderRecording();

    await new EmbedItemUseCase(items, embeddings, embedder).execute(REF);

    expect(embedder.embed).toHaveBeenCalledExactlyOnceWith([text]);
  });

  it.each([
    ["neither", { title: null, description: null, text: null }],
    ["only blank ones", { title: "", description: " \n ", text: null }],
  ])(
    "ends as empty, asking nothing and leaving no old Embeddings, for an Item with %s",
    async (_case, item) => {
      const { items, embeddings, state } = libraryHolding(item, [{ position: 0, vector: [1] }]);
      const embedder = embedderRecording();

      const result = await new EmbedItemUseCase(items, embeddings, embedder).execute(REF);

      expect(result).toEqual({ outcome: "empty" });
      expect(embedder.embed).not.toHaveBeenCalled();
      expect(state.stored).toEqual([]);
    },
  );

  it("replaces the Item's Embeddings when it runs again", async () => {
    const { items, embeddings, state } = libraryHolding(ARTICLE, [
      { position: 0, vector: [1] },
      { position: 1, vector: [2] },
    ]);

    await new EmbedItemUseCase(items, embeddings, embedderRecording()).execute(REF);

    expect(state.stored).toEqual([{ position: 0, vector: [75] }]);
  });

  it.each([
    ["deleted", REF, null],
    ["another User's", { itemId: ITEM_ID, userId: OTHER_USER_ID }, ARTICLE],
  ] as const)(
    "ends as missing, asking nothing, for an Item that's %s",
    async (_case, ref, item) => {
      const { items, embeddings } = libraryHolding(item);
      const embedder = embedderRecording();

      const result = await new EmbedItemUseCase(items, embeddings, embedder).execute(ref);

      expect(result).toEqual({ outcome: "missing" });
      expect(embedder.embed).not.toHaveBeenCalled();
    },
  );

  it("ends as missing, storing nothing, for an Item deleted while it was being embedded", async () => {
    const { items, embeddings, state, deleteItem } = libraryHolding();
    const embedder = {
      embed: vi.fn(async () => {
        deleteItem();
        return [[1]];
      }),
    } satisfies IEmbedder;

    const result = await new EmbedItemUseCase(items, embeddings, embedder).execute(REF);

    expect(result).toEqual({ outcome: "missing" });
    expect(state.stored).toEqual([]);
  });

  it("ends as unconfigured, reading nothing, without a provider", async () => {
    const { items, embeddings } = libraryHolding();

    const result = await new EmbedItemUseCase(items, embeddings).execute(REF);

    expect(result).toEqual({ outcome: "unconfigured" });
    expect(items.findEmbeddable).not.toHaveBeenCalled();
    expect(embeddings.replaceForItem).not.toHaveBeenCalled();
  });

  it("lets a provider error through, so the job is retried, keeping the Item and its Embeddings as they were", async () => {
    const before = [{ position: 0, vector: [1] }];
    const { items, embeddings, state } = libraryHolding(ARTICLE, before);
    const embedder = {
      embed: vi.fn(async (): Promise<number[][]> => {
        throw new Error("429 Too many requests");
      }),
    } satisfies IEmbedder;

    await expect(new EmbedItemUseCase(items, embeddings, embedder).execute(REF)).rejects.toThrow(
      "429 Too many requests",
    );

    expect(state.stored).toEqual(before);
    expect(items.markFailed).not.toHaveBeenCalled();
    expect(items.markFailedIfProcessing).not.toHaveBeenCalled();
  });
});
