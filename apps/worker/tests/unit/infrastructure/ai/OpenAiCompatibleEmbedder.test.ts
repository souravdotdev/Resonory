import { describe, expect, it, vi } from "vitest";
import {
  type EmbeddingsClient,
  OpenAiCompatibleEmbedder,
} from "@/infrastructure/ai/OpenAiCompatibleEmbedder";

// A vector as long as bge-m3's, every number the same.
const vectorOf = (value: number, length = 1024) => Array.from({ length }, () => value);

// A client answering every request with these vectors, each at its place in the list unless told otherwise.
function clientAnswering(...data: { embedding: number[]; index: number }[]) {
  const create = vi.fn(async (_body: unknown) => ({ data }));
  return { client: { embeddings: { create } } satisfies EmbeddingsClient, create };
}

describe("OpenAiCompatibleEmbedder", () => {
  it("asks the shared model for every text at once, as plain floats", async () => {
    const { client, create } = clientAnswering(
      { index: 0, embedding: vectorOf(1) },
      { index: 1, embedding: vectorOf(2) },
    );

    const vectors = await new OpenAiCompatibleEmbedder(client).embed(["agile", "cooking"]);

    expect(create).toHaveBeenCalledExactlyOnceWith({
      model: "@cf/baai/bge-m3",
      input: ["agile", "cooking"],
      encoding_format: "float",
    });
    expect(vectors).toEqual([vectorOf(1), vectorOf(2)]);
  });

  it("gives each text its own vector, whatever order they're answered in", async () => {
    const { client } = clientAnswering(
      { index: 1, embedding: vectorOf(2) },
      { index: 0, embedding: vectorOf(1) },
    );

    const vectors = await new OpenAiCompatibleEmbedder(client).embed(["agile", "cooking"]);

    expect(vectors).toEqual([vectorOf(1), vectorOf(2)]);
  });

  it.each([
    ["too few vectors", [{ index: 0, embedding: vectorOf(1) }]],
    ["no vectors", []],
    ["too many vectors", [0, 1, 2].map((index) => ({ index, embedding: vectorOf(1) }))],
    [
      "two vectors for one text and none for the other",
      [0, 0].map((index) => ({ index, embedding: vectorOf(1) })),
    ],
    [
      "a vector that's too short",
      [
        { index: 0, embedding: vectorOf(1) },
        { index: 1, embedding: vectorOf(1, 768) },
      ],
    ],
    [
      "a vector that's too long",
      [
        { index: 0, embedding: vectorOf(1) },
        { index: 1, embedding: vectorOf(1, 1025) },
      ],
    ],
    [
      "base64 instead of floats",
      [
        { index: 0, embedding: vectorOf(1) },
        { index: 1, embedding: "A".repeat(1024) as unknown as number[] },
      ],
    ],
  ])("throws, so the job is retried, on %s", async (_case, data) => {
    const { client } = clientAnswering(...data);

    await expect(new OpenAiCompatibleEmbedder(client).embed(["agile", "cooking"])).rejects.toThrow(
      /^The embedding model answered/,
    );
  });

  it("lets a failed call through, so the job is retried", async () => {
    const create = vi.fn(async () => {
      throw new Error("429 Too many requests");
    });

    await expect(
      new OpenAiCompatibleEmbedder({ embeddings: { create } }).embed(["agile"]),
    ).rejects.toThrow("429 Too many requests");
  });
});
