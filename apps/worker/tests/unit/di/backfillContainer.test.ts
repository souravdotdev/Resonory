import "reflect-metadata";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EMBED_ITEM_JOB, ITEM_EMBEDDING_QUEUE } from "@resonory/shared/schemas/queue";
import { WORKER_TOKENS } from "@/di/tokens";

const redis = vi.hoisted(() => ({
  shared: { duplicate: vi.fn(), disconnect: vi.fn() },
  failFast: { stub: "fail-fast connection" },
}));
// ioredis connects as soon as it's constructed, so both connections are stand-ins, and so is the
// BullMQ queue over them. The Postgres client connects lazily, which no test here makes it do.
vi.mock("@resonory/db/redis", () => ({ redisConnection: redis.shared }));

const queues = vi.hoisted(() => ({ built: [] as { name: string; opts: unknown; add: unknown }[] }));
vi.mock("bullmq", async (importOriginal) => ({
  ...(await importOriginal<typeof import("bullmq")>()),
  Queue: class {
    add = vi.fn(async (_name: string, _data: unknown, opts: { jobId: string }) => ({
      id: opts.jobId,
    }));
    close = vi.fn(async () => {});
    on = vi.fn();
    constructor(
      readonly name: string,
      readonly opts: unknown,
    ) {
      queues.built.push(this);
    }
  },
}));

async function backfillContainer() {
  vi.stubEnv("DATABASE_URL", "postgres://postgres:postgres@localhost:5433/resonory");
  redis.shared.duplicate.mockReturnValue(redis.failFast);
  vi.resetModules();
  const { createBackfillContainer } = await import("@/di/backfillContainer");
  // The fresh module graph has its own token Symbols.
  const { WORKER_TOKENS: tokens } = await import("@/di/tokens");
  return { container: createBackfillContainer(), tokens };
}

function stubEmbedding(key: string, baseUrl: string) {
  vi.stubEnv("EMBEDDING_API_KEY", key);
  vi.stubEnv("EMBEDDING_BASE_URL", baseUrl);
}
const BASE_URL = "https://api.cloudflare.com/client/v4/accounts/0123abc/ai/v1";

// Each test imports the container graph afresh, which is slow beside other turbo tasks.
vi.setConfig({ testTimeout: 30_000 });

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
  queues.built = [];
});

describe("the backfill's production container", () => {
  it.each([
    "Logger",
    "Database",
    "RedisConnection",
    "EmbeddingRepository",
    "Embedder",
    "ItemTaggingQueue",
    "ItemEmbeddingQueue",
    "QueueProvider",
    "BackfillEmbeddingsUseCase",
  ] as const satisfies readonly (keyof typeof WORKER_TOKENS)[])(
    "resolves WORKER_TOKENS.%s",
    async (name) => {
      stubEmbedding("cf-test", BASE_URL);
      const { container, tokens } = await backfillContainer();

      expect(container.get(tokens[name])).toBeDefined();
    },
  );

  it("queues onto the Item embedding queue, over a connection that gives up when Redis is down", async () => {
    stubEmbedding("cf-test", BASE_URL);
    const { container, tokens } = await backfillContainer();
    const job = {
      itemId: "3b241101-e2bb-4255-8caf-4136c566a962",
      userId: "7f1c2b9e-1a2b-4c3d-8e9f-0a1b2c3d4e5f",
    };

    const provider = container.get<{ enqueueEmbedItem(request: typeof job): Promise<boolean> }>(
      tokens.QueueProvider,
    );
    expect(await provider.enqueueEmbedItem(job)).toBe(true);

    const queue = queues.built.find(({ name }) => name === ITEM_EMBEDDING_QUEUE)!;
    expect(queue.add).toHaveBeenCalledExactlyOnceWith(EMBED_ITEM_JOB, job, expect.anything());
    expect(queue.opts).toEqual({ connection: redis.failFast });
    // The shared connection retries for ever, and would keep the process from ending.
    expect(redis.shared.disconnect).toHaveBeenCalledOnce();
    const { retryStrategy } = redis.shared.duplicate.mock.calls[0]![0];
    expect(retryStrategy(1)).toEqual(expect.any(Number));
    expect(retryStrategy(100)).toBeNull();
  });

  it("has no embedder without the settings, so the use case queues nothing", async () => {
    stubEmbedding("", "");
    const { container, tokens } = await backfillContainer();

    const useCase = container.get<{ execute(): Promise<unknown> }>(
      tokens.BackfillEmbeddingsUseCase,
    );
    expect(await useCase.execute()).toEqual({ outcome: "unconfigured" });
  });

  it("refuses to start with only one of the settings", async () => {
    stubEmbedding("cf-test", "");

    await expect(backfillContainer()).rejects.toThrow("EMBEDDING_BASE_URL");
  });
});
