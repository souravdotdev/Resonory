import { createServer, type RequestListener, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { inspect } from "node:util";
import OpenAI from "openai";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EmbedderError } from "@/domain/errors";
import {
  type EmbeddingsClient,
  OpenAiCompatibleEmbedder,
} from "@/infrastructure/ai/OpenAiCompatibleEmbedder";

const QUERY = "how to leave my job quietly";

// A vector as long as bge-m3's, every number the same.
const vectorOf = (value: number, length = 1024) => Array.from({ length }, () => value);

// A client answering every request with these vectors.
function clientAnswering(...data: { embedding: number[]; index: number }[]) {
  const create = vi.fn(async (_body: unknown, _options: unknown) => ({ data }));
  return { client: { embeddings: { create } } satisfies EmbeddingsClient, create };
}

// What embedding the query failed with.
async function failureOf(embedder: OpenAiCompatibleEmbedder): Promise<unknown> {
  return embedder.embed(QUERY).then(
    () => {
      throw new Error("Expected embedding to fail, but it succeeded");
    },
    (error: unknown) => error,
  );
}

describe("OpenAiCompatibleEmbedder", () => {
  it("asks the shared model for the text alone, as plain floats", async () => {
    const { client, create } = clientAnswering({ index: 0, embedding: vectorOf(1) });

    const vector = await new OpenAiCompatibleEmbedder(client).embed(QUERY);

    expect(create).toHaveBeenCalledExactlyOnceWith(
      { model: "@cf/baai/bge-m3", input: [QUERY], encoding_format: "float" },
      { signal: expect.any(AbortSignal) },
    );
    expect(vector).toEqual(vectorOf(1));
  });

  it.each([
    ["no vectors", []],
    ["two vectors", [0, 1].map((index) => ({ index, embedding: vectorOf(1) }))],
    ["a vector for another text", [{ index: 1, embedding: vectorOf(1) }]],
    ["a vector that's too short", [{ index: 0, embedding: vectorOf(1, 768) }]],
    ["a vector that's too long", [{ index: 0, embedding: vectorOf(1, 1025) }]],
    [
      "base64 instead of floats",
      [{ index: 0, embedding: "A".repeat(1024) as unknown as number[] }],
    ],
  ])("fails on %s", async (_case, data) => {
    const { client } = clientAnswering(...data);

    const failure = await failureOf(new OpenAiCompatibleEmbedder(client));

    expect(failure).toBeInstanceOf(EmbedderError);
    expect((failure as Error).message).toMatch(/^The embedding model answered/);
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

  it("says which status a refused call got, and nothing the provider wrote back", async () => {
    const { embedder } = await embedderOver((_request, response) => {
      response.writeHead(429, { "content-type": "application/json", "x-echo": QUERY });
      response.end(JSON.stringify({ error: { message: `No room for "${QUERY}"`, code: QUERY } }));
    });

    const failure = await failureOf(embedder);

    expect(failure).toBeInstanceOf(EmbedderError);
    expect((failure as Error).message).toBe("The embedding model answered 429");
    // Everything the logger could reach: the stack, a cause, any property.
    expect(inspect(failure, { depth: null, showHidden: true })).not.toContain(QUERY);
  });

  it("carries nothing of an answer that isn't JSON", async () => {
    const { embedder } = await embedderOver((_request, response) => {
      response.writeHead(200, { "content-type": "application/json" });
      response.end(`${QUERY} is not JSON`);
    });

    const failure = await failureOf(embedder);

    expect(failure).toBeInstanceOf(EmbedderError);
    expect(inspect(failure, { depth: null, showHidden: true })).not.toContain(QUERY);
  });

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
  ])("gives up at the timeout on a provider that %s", async (_case, listener) => {
    // Long enough to connect on a busy machine, so what's cut off is the stall.
    const { embedder, requests } = await embedderOver(listener, 500);
    const startedAt = Date.now();

    const failure = await failureOf(embedder);

    expect(failure).toBeInstanceOf(EmbedderError);
    expect((failure as Error).message).toBe("The embedding model took longer than 500 ms");
    expect(Date.now() - startedAt).toBeLessThan(3_000);
    // Not asked again. None at all would only mean the machine was too busy to connect in time.
    expect(requests.length).toBeLessThanOrEqual(1);
  });

  it("allows 3 seconds unless told otherwise", async () => {
    const timeout = vi.spyOn(AbortSignal, "timeout");
    const { client } = clientAnswering({ index: 0, embedding: vectorOf(1) });

    await new OpenAiCompatibleEmbedder(client).embed(QUERY);

    expect(timeout).toHaveBeenCalledExactlyOnceWith(3_000);
  });
});
