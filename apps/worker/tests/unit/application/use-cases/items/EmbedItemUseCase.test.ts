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
    findUnembedded: vi.fn(async () => []),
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

// Embeds an Item with this Text and gives back the texts that reached the embedder.
async function textsEmbedded(item: Partial<EmbeddableItem>): Promise<string[]> {
  const { items, embeddings } = libraryHolding({
    title: null,
    description: null,
    text: null,
    ...item,
  });
  const embedder = embedderRecording();
  await new EmbedItemUseCase(items, embeddings, embedder).execute(REF);
  return embedder.embed.mock.calls.flatMap(([texts]) => texts);
}

describe("EmbedItemUseCase", () => {
  it("stores one Embedding, at position 0, of the title and description of an Item with no Text", async () => {
    const { items, embeddings, state } = libraryHolding();
    const embedder = embedderRecording();

    const result = await new EmbedItemUseCase(items, embeddings, embedder).execute(REF);

    const text = "Sprint retrospectives that work\n\nHow a team learns from its last two weeks.";
    expect(embedder.embed).toHaveBeenCalledExactlyOnceWith([text]);
    expect(state.stored).toEqual([{ position: 0, vector: [75] }]);
    expect(result).toEqual({ outcome: "embedded", embeddings: 1, passages: 0 });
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

  it("embeds the Text too, from position 1, with the Item's title for context", async () => {
    const { items, embeddings, state } = libraryHolding({
      ...ARTICLE,
      text: "Start with what went well.",
    });
    const embedder = embedderRecording();

    const result = await new EmbedItemUseCase(items, embeddings, embedder).execute(REF);

    expect(embedder.embed).toHaveBeenCalledExactlyOnceWith([
      "Sprint retrospectives that work\n\nHow a team learns from its last two weeks.",
      "Sprint retrospectives that work\n\nStart with what went well.",
    ]);
    expect(state.stored).toEqual([
      { position: 0, vector: [75] },
      { position: 1, vector: [59] },
    ]);
    expect(result).toEqual({ outcome: "embedded", embeddings: 2, passages: 1 });
  });

  it("gives an Item with neither title nor description only its passages, from position 1", async () => {
    const { items, embeddings, state } = libraryHolding({
      title: null,
      description: " ",
      text: "Start with what went well.",
    });
    const embedder = embedderRecording();

    const result = await new EmbedItemUseCase(items, embeddings, embedder).execute(REF);

    expect(embedder.embed).toHaveBeenCalledExactlyOnceWith(["Start with what went well."]);
    expect(state.stored).toEqual([{ position: 1, vector: [26] }]);
    expect(result).toEqual({ outcome: "embedded", embeddings: 1, passages: 1 });
  });

  it("makes no passage of a blank Text", async () => {
    expect(await textsEmbedded({ title: "Agile", text: " \n\n " })).toEqual(["Agile"]);
  });

  describe("splitting a Text into passages", () => {
    // Words of nine letters and a space, all different: "w00000000 w00000001 …".
    const words = (howMany: number) =>
      Array.from({ length: howMany }, (_, index) => `w${String(index).padStart(8, "0")}`);
    // Nothing to cut at: "0000000100000002…", so any stretch says where it's from.
    const unbroken = (length: number) =>
      Array.from({ length: Math.ceil(length / 8) }, (_, index) => String(index).padStart(8, "0"))
        .join("")
        .slice(0, length);

    it("keeps a Text of 2,000 characters whole, and splits a longer one", async () => {
      const text = unbroken(2001);

      expect(await textsEmbedded({ text: text.slice(0, 2000) })).toEqual([text.slice(0, 2000)]);
      expect(await textsEmbedded({ text })).toEqual([text.slice(0, 2000), text.slice(1800)]);
    });

    it("cuts mid-word when there's nowhere else, each passage repeating the last 200 characters", async () => {
      const text = unbroken(5000);

      expect(await textsEmbedded({ text })).toEqual([
        text.slice(0, 2000),
        text.slice(1800, 3800),
        text.slice(3600, 5000),
      ]);
    });

    it("sends the title with every passage", async () => {
      const text = unbroken(5000);

      expect(await textsEmbedded({ title: " Numbers ", text })).toEqual([
        "Numbers",
        `Numbers\n\n${text.slice(0, 2000)}`,
        `Numbers\n\n${text.slice(1800, 3800)}`,
        `Numbers\n\n${text.slice(3600, 5000)}`,
      ]);
    });

    it("cuts at a paragraph before a later sentence or word", async () => {
      const first = `${"word ".repeat(340)}end.`;
      const text = `${first}\n\nShort one. ${"more ".repeat(400)}`;

      expect((await textsEmbedded({ text }))[0]).toBe(first);
    });

    it.each([
      ["a full stop", "end."],
      ["a question in quotes", 'end?"'],
      ["an Arabic question mark", "end؟"],
    ])("cuts after a sentence ending in %s before a later word", async (_case, end) => {
      const first = `${"word ".repeat(360)}${end}`;

      expect((await textsEmbedded({ text: `${first} ${"more ".repeat(400)}` }))[0]).toBe(first);
    });

    it("cuts after a sentence in a language written without spaces", async () => {
      const first = `${"文".repeat(1800)}。`;

      expect((await textsEmbedded({ text: first + "字".repeat(1000) }))[0]).toBe(first);
    });

    it("doesn't take the point in a number for the end of a sentence", async () => {
      const text = `${"word ".repeat(360)}3.14 ${"more ".repeat(400)}`;

      expect((await textsEmbedded({ text }))[0]).toMatch(/ more$/);
    });

    it("looks for a break only near the end, so passages stay about 2,000 characters", async () => {
      const text = `A title of its own.\n\n${"word ".repeat(1000)}`;

      expect((await textsEmbedded({ text }))[0]!.length).toBeGreaterThan(1900);
    });

    it("cuts captions with no punctuation between words, losing none", async () => {
      const captions = words(1000);

      const passages = await textsEmbedded({ text: captions.join(" ") });

      const kept = passages.map((passage) => passage.split(" "));
      // Every word is whole, and none is missing.
      expect(new Set(kept.flat())).toEqual(new Set(captions));
      expect(passages.every((passage) => passage.length <= 2000)).toBe(true);
      // Each passage starts with the last 20 or so ten-character words of the one before.
      for (const [index, passage] of kept.slice(1).entries()) {
        const before = kept[index]!;
        const shared = before.length - before.indexOf(passage[0]!);
        expect(shared).toBeGreaterThanOrEqual(20);
        expect(shared).toBeLessThanOrEqual(21);
      }
    });

    it.each([
      ["one emoji", "😀"],
      ["a family, joined from several", "👨‍👩‍👧‍👦"],
      ["a flag", "🇮🇳"],
      ["a skin tone", "👍🏽"],
    ])(
      "never cuts %s in half, where a passage ends or where the next starts",
      async (_case, emoji) => {
        // Moved along a character at a time, so every way of landing on an emoji comes up.
        for (let offset = 0; offset < emoji.length; offset++) {
          const text = "x".repeat(offset) + emoji.repeat(Math.ceil(4500 / emoji.length));

          const passages = await textsEmbedded({ text });

          expect(passages.length).toBeGreaterThan(1);
          for (const passage of passages) {
            expect(passage.replace(/^x+/, "").replaceAll(emoji, "")).toBe("");
          }
        }
      },
    );

    it("gets to the end of a Text that's one endless emoji", async () => {
      // A person joined to the next, over and over: one character to a reader, with nowhere to cut.
      const text = Array.from({ length: 2000 }, () => "👩").join("\u200d");

      const passages = await textsEmbedded({ text });

      expect(passages.at(-1)!.endsWith("👩")).toBe(true);
      expect(passages.every((passage) => passage.length <= 2000)).toBe(true);
      // No half of a character: \p{Surrogate} only matches one on its own.
      expect(passages.some((passage) => /\p{Surrogate}/u.test(passage))).toBe(false);
    });

    it("splits the longest Text into about 57 passages, the same ones every time", async () => {
      const text = words(10_000).join(" ");

      const passages = await textsEmbedded({ text });

      expect(passages.length).toBeGreaterThanOrEqual(55);
      expect(passages.length).toBeLessThanOrEqual(60);
      expect(passages.at(-1)!.endsWith("w00009999")).toBe(true);
      expect(await textsEmbedded({ text })).toEqual(passages);
    });
  });

  it("stores each passage's vector at its own position", async () => {
    const { items, embeddings, state } = libraryHolding({
      title: "Agile",
      description: null,
      text: "x".repeat(4000),
    });

    await new EmbedItemUseCase(items, embeddings, embedderRecording()).execute(REF);

    // Five letters of title, then each passage under it: 2,000, 2,000 and the last 400 characters.
    expect(state.stored).toEqual([
      { position: 0, vector: [5] },
      { position: 1, vector: [2007] },
      { position: 2, vector: [2007] },
      { position: 3, vector: [407] },
    ]);
  });

  it("leaves no old passages when it runs again with fewer", async () => {
    const library = libraryHolding({ ...ARTICLE, text: "x".repeat(4000) });
    const useCase = new EmbedItemUseCase(library.items, library.embeddings, embedderRecording());
    await useCase.execute(REF);
    expect(library.state.stored).toHaveLength(4);

    library.state.item = { ...ARTICLE, text: "x" };
    await useCase.execute(REF);

    expect(library.state.stored.map(({ position }) => position)).toEqual([0, 1]);
  });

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
