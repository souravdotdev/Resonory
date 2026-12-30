import "reflect-metadata";
import { afterEach, describe, expect, it, vi } from "vitest";
import { WORKER_TOKENS } from "@/di/tokens";
import { createRecordingLogger } from "../testLogger";

// ioredis connects as soon as it's constructed, so the shared Redis connection
// is a stand-in. The Postgres client connects lazily, on its first query, which
// no test here makes.
vi.mock("@resonory/db/redis", () => ({ redisConnection: { stub: "redis connection" } }));

// importing the db client validates DATABASE_URL, so it's stubbed before a fresh
// copy of the container is imported.
async function embeddingContainer() {
  vi.stubEnv("DATABASE_URL", "postgres://postgres:postgres@localhost:5433/resonory");
  vi.resetModules();
  const { createEmbeddingContainer } = await import("@/di/embeddingContainer");
  // The fresh module graph has its own token Symbols.
  const { WORKER_TOKENS: tokens } = await import("@/di/tokens");
  return { container: createEmbeddingContainer(), tokens };
}

const BASE_URL = "https://api.cloudflare.com/client/v4/accounts/0123abc/ai/v1";

// The embedder is bound only with both settings.
function stubEmbedding() {
  vi.stubEnv("EMBEDDING_API_KEY", "cf-test");
  vi.stubEnv("EMBEDDING_BASE_URL", BASE_URL);
}

// Each test imports the whole container graph afresh, openai's SDK included. That
// is slow when turbo runs the suite beside typecheck and lint, so the default
// 5s isn't enough.
vi.setConfig({ testTimeout: 30_000 });

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

// What the embedding worker holds: no page fetcher, parsers or queue producer.
const EMBEDDING_TOKENS = [
  "Logger",
  "Database",
  "RedisConnection",
  "ItemRepository",
  "TagRepository",
  "EmbeddingRepository",
  "Embedder",
  "EmbedItemUseCase",
] as const satisfies readonly (keyof typeof WORKER_TOKENS)[];

describe("the embedding worker's production container", () => {
  it.each(EMBEDDING_TOKENS)("resolves WORKER_TOKENS.%s", async (name) => {
    stubEmbedding();
    const { container, tokens } = await embeddingContainer();

    expect(container.get(tokens[name])).toBeDefined();
  });

  it.each(
    (Object.keys(WORKER_TOKENS) as (keyof typeof WORKER_TOKENS)[]).filter(
      (name) => !(EMBEDDING_TOKENS as readonly string[]).includes(name),
    ),
  )("binds no WORKER_TOKENS.%s", async (name) => {
    stubEmbedding();
    const { container, tokens } = await embeddingContainer();

    expect(container.isBound(tokens[name])).toBe(false);
  });

  it("embeds through the OpenAI-compatible endpoint when both settings are given", async () => {
    stubEmbedding();
    const { container, tokens } = await embeddingContainer();
    const { OpenAiCompatibleEmbedder } =
      await import("@/infrastructure/ai/OpenAiCompatibleEmbedder");

    expect(container.get(tokens.Embedder)).toBeInstanceOf(OpenAiCompatibleEmbedder);
  });

  it("starts with embedding off when neither setting is given", async () => {
    vi.stubEnv("EMBEDDING_API_KEY", "");
    vi.stubEnv("EMBEDDING_BASE_URL", "");
    const { container, tokens } = await embeddingContainer();

    // EmbedItemUseCase then gets no embedder, and skips every Item.
    expect(container.isBound(tokens.Embedder)).toBe(false);
    expect(container.get(tokens.EmbedItemUseCase)).toBeDefined();
  });

  it.each(["EMBEDDING_API_KEY", "EMBEDDING_BASE_URL"])(
    "refuses to start when only %s is missing",
    async (missing) => {
      stubEmbedding();
      vi.stubEnv(missing, "");

      await expect(embeddingContainer()).rejects.toThrow(missing);
    },
  );
});

describe("embedder", () => {
  async function freshEmbedder() {
    vi.stubEnv("DATABASE_URL", "postgres://postgres:postgres@localhost:5433/resonory");
    vi.resetModules();
    const { embedder } = await import("@/di/embeddingContainer");
    return embedder;
  }

  it("says at info, with no Item id bound, that embedding is off without its settings", async () => {
    vi.stubEnv("EMBEDDING_API_KEY", "");
    vi.stubEnv("EMBEDDING_BASE_URL", "");
    const logger = createRecordingLogger();

    expect((await freshEmbedder())(logger)).toBeNull();
    expect(logger.logs).toEqual([
      {
        level: "info",
        bindings: {},
        fields: {},
        msg: "Embedding isn't configured; Items get no Embeddings",
      },
    ]);
  });

  // The real client over a stand-in network: what actually goes on the wire.
  it("asks the configured endpoint for plain floats, once, with the key", async () => {
    stubEmbedding();
    const vector = Array.from({ length: 1024 }, () => 0.5);
    const fetch = vi.fn(async (_url: unknown, _init?: RequestInit) =>
      Response.json({
        object: "list",
        data: [{ object: "embedding", index: 0, embedding: vector }],
      }),
    );
    vi.stubGlobal("fetch", fetch);

    const vectors = await (await freshEmbedder())(createRecordingLogger())!.embed(["agile"]);

    expect(vectors).toEqual([vector]);
    const [url, init] = fetch.mock.calls[0]!;
    expect(String(url)).toBe(`${BASE_URL}/embeddings`);
    expect(new Headers(init!.headers).get("authorization")).toBe("Bearer cf-test");
    expect(JSON.parse(init!.body as string)).toEqual({
      model: "@cf/baai/bge-m3",
      input: ["agile"],
      encoding_format: "float",
    });
  });

  it("leaves retries to BullMQ: a refused call isn't tried again", async () => {
    stubEmbedding();
    const fetch = vi.fn(async () => Response.json({ errors: [] }, { status: 429 }));
    vi.stubGlobal("fetch", fetch);

    const embedding = (await freshEmbedder())(createRecordingLogger())!.embed(["agile"]);

    await expect(embedding).rejects.toThrow("429");
    expect(fetch).toHaveBeenCalledOnce();
  });

  // At its "debug" level the client prints the provider's answers, past the worker's own logger.
  it("keeps the client from logging, even with OPENAI_LOG set", async () => {
    stubEmbedding();
    vi.stubEnv("OPENAI_LOG", "debug");
    vi.stubGlobal("fetch", async () => new Response("agile", { status: 400 }));
    const printed = (["debug", "info", "warn", "error", "log"] as const).map((method) =>
      vi.spyOn(console, method).mockImplementation(() => {}),
    );

    const embedding = (await freshEmbedder())(createRecordingLogger())!.embed(["agile"]);

    await expect(embedding).rejects.toThrow();
    expect(printed.flatMap((spy) => spy.mock.calls)).toEqual([]);
  });
});
