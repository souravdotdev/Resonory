import "reflect-metadata";
import type { S3Client } from "@aws-sdk/client-s3";
import { Container } from "inversify";
import { afterEach, describe, expect, it, vi } from "vitest";
import { WORKER_TOKENS } from "@/di/tokens";
import { createRecordingLogger } from "../testLogger";

// ioredis connects as soon as it's constructed, so the shared Redis connection
// is a stand-in. The Postgres client connects lazily, on its first query, which
// no test here makes.
vi.mock("@resonory/db/redis", () => ({ redisConnection: { stub: "redis connection" } }));
// The BullMQ queues the processing worker produces onto would connect to Redis at import, too.
vi.mock("@/infrastructure/queue/itemTaggingQueue", () => ({
  itemTaggingQueue: { stub: "item tagging queue" },
}));
vi.mock("@/infrastructure/queue/itemEmbeddingQueue", () => ({
  itemEmbeddingQueue: { stub: "item embedding queue" },
}));

// importing the db client validates DATABASE_URL, so it's stubbed before a fresh
// copy of the container is imported.
async function productionContainer() {
  vi.stubEnv("DATABASE_URL", "postgres://postgres:postgres@localhost:5433/resonory");
  vi.resetModules();
  const { createProcessingContainer } = await import("@/di/processingContainer");
  // The fresh module graph has its own token Symbols.
  const { WORKER_TOKENS: tokens } = await import("@/di/tokens");
  return { container: createProcessingContainer(), tokens };
}

// The Thumbnail store is bound only with the S3 bucket configured: here, the local SeaweedFS's settings.
const S3_SETTINGS = {
  S3_ENDPOINT: "http://localhost:8334",
  S3_ACCESS_KEY_ID: "resonory-dev",
  S3_SECRET_ACCESS_KEY: "resonory-dev-secret",
  S3_BUCKET: "thumbnails",
  S3_FORCE_PATH_STYLE: "true",
};

function stubS3Storage() {
  for (const [name, value] of Object.entries(S3_SETTINGS)) vi.stubEnv(name, value);
}

// A developer's shell may export S3_* settings, so a test wanting none empties them all.
function stubNoS3Storage() {
  for (const name of [...Object.keys(S3_SETTINGS), "S3_REGION"]) vi.stubEnv(name, "");
}

// Each test imports the whole container graph afresh, openai's SDK included. That
// is slow when turbo runs the suite beside typecheck and lint, so the default
// 5s isn't enough.
vi.setConfig({ testTimeout: 30_000 });

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

// Everything the processing worker needs, and nothing only AI tagging, embedding or the backfill uses.
const OTHER_PROCESSES_ONLY = [
  "TagSuggester",
  "TagItemUseCase",
  "EmbeddingRepository",
  "Embedder",
  "EmbedItemUseCase",
  "BackfillEmbeddingsUseCase",
] as const;

describe("the processing worker's production container", () => {
  it.each(
    (Object.keys(WORKER_TOKENS) as (keyof typeof WORKER_TOKENS)[]).filter(
      (name) => !(OTHER_PROCESSES_ONLY as readonly string[]).includes(name),
    ),
  )("resolves WORKER_TOKENS.%s", async (name) => {
    stubS3Storage();
    const { container, tokens } = await productionContainer();

    expect(container.get(tokens[name])).toBeDefined();
  });

  it("holds no AI client, even with the AI tagging and embedding settings given", async () => {
    vi.stubEnv("AI_TAGGING_API_KEY", "gsk_test");
    vi.stubEnv("EMBEDDING_API_KEY", "cf-test");
    vi.stubEnv("EMBEDDING_BASE_URL", "https://api.cloudflare.com/client/v4/accounts/0123abc/ai/v1");
    const { container, tokens } = await productionContainer();

    expect(container.isBound(tokens.TagSuggester)).toBe(false);
    expect(container.isBound(tokens.TagItemUseCase)).toBe(false);
    expect(container.isBound(tokens.Embedder)).toBe(false);
    expect(container.isBound(tokens.EmbedItemUseCase)).toBe(false);
  });

  it("keeps Thumbnails in the S3 bucket when it is configured", async () => {
    stubS3Storage();
    const { container, tokens } = await productionContainer();
    const { S3ThumbnailStore } = await import("@/infrastructure/storage/S3ThumbnailStore");

    expect(container.get(tokens.ThumbnailStore)).toBeInstanceOf(S3ThumbnailStore);
    expect(container.get(tokens.ThumbnailBucket)).toBe("thumbnails");
    expect(container.isBound(tokens.ThumbnailS3Client)).toBe(true);
  });

  // The AWS SDK's default adds CRC32 checksums to every upload, which not every
  // S3-compatible store accepts; WHEN_REQUIRED sends them only where S3 demands one.
  it("computes and checks S3 checksums only when an operation requires one", async () => {
    stubS3Storage();
    const { container, tokens } = await productionContainer();
    const client = container.get<S3Client>(tokens.ThumbnailS3Client);

    expect(await client.config.requestChecksumCalculation()).toBe("WHEN_REQUIRED");
    expect(await client.config.responseChecksumValidation()).toBe("WHEN_REQUIRED");
  });

  it("starts without Thumbnails when no S3 setting is given", async () => {
    stubNoS3Storage();
    const { container, tokens } = await productionContainer();

    // ProcessItemUseCase then gets no store, and downloads no image.
    expect(container.isBound(tokens.ThumbnailStore)).toBe(false);
    expect(container.isBound(tokens.ThumbnailS3Client)).toBe(false);
    expect(container.get(tokens.ProcessItemUseCase)).toBeDefined();
  });

  it("refuses to start when only some S3 settings are given", async () => {
    stubS3Storage();
    vi.stubEnv("S3_SECRET_ACCESS_KEY", "");

    await expect(productionContainer()).rejects.toThrow("S3_SECRET_ACCESS_KEY");
  });

  it("refuses to start when S3_ENDPOINT isn't an http(s) URL", async () => {
    stubS3Storage();
    vi.stubEnv("S3_ENDPOINT", "ftp://localhost:8334");

    await expect(productionContainer()).rejects.toThrow("S3_ENDPOINT");
  });
});

describe("bindThumbnailStore", () => {
  it("warns, with no Item id bound, that Thumbnails are off when no S3 setting is given", async () => {
    stubNoS3Storage();
    vi.stubEnv("DATABASE_URL", "postgres://postgres:postgres@localhost:5433/resonory");
    vi.resetModules();
    const { bindThumbnailStore } = await import("@/di/processingContainer");
    const logger = createRecordingLogger();

    bindThumbnailStore(new Container(), logger);

    expect(logger.logs).toEqual([
      {
        level: "warn",
        bindings: {},
        fields: {},
        msg: "S3 storage isn't configured; Items get no Thumbnails",
      },
    ]);
  });

  it("warns of nothing when the S3 bucket is configured", async () => {
    stubS3Storage();
    vi.stubEnv("DATABASE_URL", "postgres://postgres:postgres@localhost:5433/resonory");
    vi.resetModules();
    const { bindThumbnailStore } = await import("@/di/processingContainer");
    const logger = createRecordingLogger();

    bindThumbnailStore(new Container(), logger);

    expect(logger.logs).toEqual([]);
  });
});
