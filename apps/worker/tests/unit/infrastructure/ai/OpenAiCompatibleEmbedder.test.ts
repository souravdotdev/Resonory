import { createServer, type RequestListener, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import OpenAI from "openai";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  type EmbeddingsClient,
  OpenAiCompatibleEmbedder,
} from "@/infrastructure/ai/OpenAiCompatibleEmbedder";

// A vector as long as bge-m3's, every number the same.
const vectorOf = (value: number, length = 1024) => Array.from({ length }, () => value);

// A client answering every request with these vectors, each at its place in the list unless told otherwise.
function clientAnswering(...data: { embedding: number[]; index: number }[]) {
  const create = vi.fn(async (_body: unknown, _options: unknown) => ({ data }));
  return { client: { embeddings: { create } } satisfies EmbeddingsClient, create };
}

describe("OpenAiCompatibleEmbedder", () => {
  it("asks the shared model for a few texts in one call, as plain floats", async () => {
    const { client, create } = clientAnswering(
      { index: 0, embedding: vectorOf(1) },
      { index: 1, embedding: vectorOf(2) },
    );

    const vectors = await new OpenAiCompatibleEmbedder(client).embed(["agile", "cooking"]);

    expect(create).toHaveBeenCalledExactlyOnceWith(
      {
        model: "@cf/baai/bge-m3",
        input: ["agile", "cooking"],
        encoding_format: "float",
      },
      { signal: expect.any(AbortSignal) },
    );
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

  // A client that answers each text with a vector of the number it's made of, last text first.
  function clientReadingNumbers() {
    const create = vi.fn(async ({ input }: { input: unknown }) => ({
      data: (input as string[])
        .map((text, index) => ({ index, embedding: vectorOf(Number(text)) }))
        .reverse(),
    }));
    return { client: { embeddings: { create } } satisfies EmbeddingsClient, create };
  }
  const numbers = (howMany: number) => Array.from({ length: howMany }, (_, index) => `${index}`);

  it.each([
    [25, [25]],
    [26, [25, 1]],
    [58, [25, 25, 8]],
  ])(
    "asks for %i texts at most 25 at a time, each still getting its own vector",
    async (howMany, callSizes) => {
      const { client, create } = clientReadingNumbers();

      const vectors = await new OpenAiCompatibleEmbedder(client).embed(numbers(howMany));

      expect(create.mock.calls.map(([{ input }]) => (input as string[]).length)).toEqual(callSizes);
      expect(vectors.map((vector) => vector[0])).toEqual(numbers(howMany).map(Number));
    },
  );

  it("makes one call at a time, and no more once one fails", async () => {
    const create = vi
      .fn<EmbeddingsClient["embeddings"]["create"]>()
      .mockRejectedValue(new Error("429 Too many requests"));

    await expect(
      new OpenAiCompatibleEmbedder({ embeddings: { create } }).embed(numbers(58)),
    ).rejects.toThrow("429 Too many requests");
    expect(create).toHaveBeenCalledOnce();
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

describe("OpenAiCompatibleEmbedder over the real client", () => {
  let server: Server | undefined;

  afterEach(async () => {
    vi.restoreAllMocks();
    server?.closeAllConnections();
    await new Promise((resolve) => (server ? server.close(resolve) : resolve(undefined)));
    server = undefined;
  });

  // The real `openai` client, asking a local server that answers with `listener`.
  async function embedderOver(listener: RequestListener, timeoutMs?: number) {
    const requests: string[] = [];
    server = createServer((request, response) => {
      requests.push(request.url ?? "");
      listener(request, response);
    });
    await new Promise<void>((resolve) => server!.listen(0, "127.0.0.1", resolve));
    const { port } = server.address() as AddressInfo;
    const client = new OpenAI({
      apiKey: "cf-test",
      baseURL: `http://127.0.0.1:${port}/ai/v1`,
      maxRetries: 0,
    });
    return { embedder: new OpenAiCompatibleEmbedder(client, timeoutMs), requests };
  }

  it.each<[string, RequestListener]>([
    ["never answers", () => {}],
    [
      "stalls part-way through its answer",
      (_request, response) => {
        response.writeHead(200, { "content-type": "application/json" });
        response.write('{"data":[');
      },
    ],
    [
      "stalls part-way through an error",
      (_request, response) => {
        response.writeHead(500, { "content-type": "application/json" });
        response.write('{"error":');
      },
    ],
  ])(
    "gives up at the timeout on a provider that %s",
    { timeout: 2_000 },
    async (_case, listener) => {
      const { embedder, requests } = await embedderOver(listener, 100);

      await expect(embedder.embed(["agile"])).rejects.toThrow();

      expect(requests).toHaveLength(1);
    },
  );

  it("allows each call 10 seconds of its own unless told otherwise", async () => {
    const timeout = vi.spyOn(AbortSignal, "timeout");
    const create = vi.fn(async ({ input }: { input: unknown }) => ({
      data: (input as string[]).map((_text, index) => ({ index, embedding: vectorOf(1) })),
    }));

    await new OpenAiCompatibleEmbedder({ embeddings: { create } }).embed(Array(26).fill("agile"));

    expect(timeout.mock.calls).toEqual([[10_000], [10_000]]);
  });
});
