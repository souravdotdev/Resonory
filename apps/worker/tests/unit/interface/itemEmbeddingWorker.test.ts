import "reflect-metadata";
import { UnrecoverableError, Worker } from "bullmq";
import { Container } from "inversify";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { EMBED_ITEM_JOB, ITEM_EMBEDDING_QUEUE } from "@resonory/shared/schemas/queue";
import type { EmbedItemResult } from "@/application/dto/items/EmbedItemResult";
import type { EmbedItemUseCase } from "@/application/use-cases/items/EmbedItemUseCase";
import { WORKER_TOKENS } from "@/di/tokens";
import type { WorkerLimits } from "@/infrastructure/queue/workerLimitsEnv";
import { createItemEmbeddingWorker } from "@/interface/itemEmbeddingWorker";
import { NO_LIMITS } from "../../support/noLimits";
import { createRecordingLogger } from "../testLogger";

// BullMQ's Worker would connect to Redis; a stand-in records how the factory builds it.
vi.mock("bullmq", async (importOriginal) => {
  const actual = await importOriginal<typeof import("bullmq")>();
  return { ...actual, Worker: vi.fn() };
});

const ITEM_ID = "00000000-0000-4000-8000-000000000001";
const USER_ID = "7f1c2b9e-1a2b-4c3d-8e9f-0a1b2c3d4e5f";
const FINISHED_ON = Date.parse("2026-04-01T00:00:00.000Z");

interface EmbedJob {
  name: string;
  data: unknown;
  updateData?: (data: unknown) => Promise<void>;
}
interface FailedJob extends EmbedJob {
  id: string;
  attemptsMade: number;
  opts: { attempts: number };
  finishedOn?: number;
}
type FailedListener = (job: FailedJob | undefined, error: Error) => void;

// The embedding worker as the factory builds it, over an Embed Item use case stand-in.
function embeddingWorker(
  result: EmbedItemResult = { outcome: "embedded", embeddings: 1, passages: 0 },
  limits: WorkerLimits = NO_LIMITS,
) {
  const useCase = { execute: vi.fn(async () => result) };
  const logger = createRecordingLogger();
  const container = new Container();
  container
    .bind<Pick<EmbedItemUseCase, "execute">>(WORKER_TOKENS.EmbedItemUseCase)
    .toConstantValue(useCase);
  container.bind(WORKER_TOKENS.Logger).toConstantValue(logger);

  const listeners = new Map<string, FailedListener>();
  vi.mocked(Worker).mockImplementation(function () {
    return { on: (event: string, listener: FailedListener) => void listeners.set(event, listener) };
  } as never);
  createItemEmbeddingWorker(container, { host: "redis" }, limits);

  const [queue, processor, options] = vi.mocked(Worker).mock.calls[0]!;
  return {
    useCase,
    logger,
    queue,
    options,
    run: processor as unknown as (job: EmbedJob) => Promise<void>,
    fail: (job: FailedJob | undefined, error: Error) => listeners.get("failed")!(job, error),
  };
}

const embedJob = (data: unknown = { itemId: ITEM_ID, userId: USER_ID }): EmbedJob => ({
  name: EMBED_ITEM_JOB,
  data,
});

function failedJob(attemptsMade: number, finished: boolean): FailedJob {
  return {
    ...embedJob(),
    id: "42",
    attemptsMade,
    opts: { attempts: 3 },
    ...(finished ? { finishedOn: FINISHED_ON } : {}),
  };
}

beforeEach(() => {
  vi.mocked(Worker).mockReset();
});

describe("the embedding worker", () => {
  it("listens only on the Item embedding queue, over the given Redis connection", () => {
    const worker = embeddingWorker();

    expect(worker.queue).toBe(ITEM_EMBEDDING_QUEUE);
  });

  it("runs one job at a time, with no limiter and BullMQ's lock duration, when nothing is tuned", () => {
    const worker = embeddingWorker();

    expect(worker.options).toEqual({ connection: { host: "redis" }, concurrency: 1 });
    expect(worker.options).not.toHaveProperty("limiter");
    expect(worker.options).not.toHaveProperty("lockDuration");
  });

  it("runs as many jobs at once as its concurrency says", () => {
    const worker = embeddingWorker(undefined, { ...NO_LIMITS, concurrency: 5 });

    expect(worker.options).toMatchObject({ concurrency: 5 });
  });

  it("starts at most max jobs per window when it has a rate limit", () => {
    const worker = embeddingWorker(undefined, {
      ...NO_LIMITS,
      limiter: { max: 30, duration: 60000 },
    });

    expect(worker.options).toMatchObject({ limiter: { max: 30, duration: 60000 } });
  });

  it("holds a job's lock for its lock duration", () => {
    const worker = embeddingWorker(undefined, { ...NO_LIMITS, lockDuration: 120000 });

    expect(worker.options).toMatchObject({ lockDuration: 120000 });
  });

  it("embeds the Item of a valid Embed Item job, scoped to its User", async () => {
    const worker = embeddingWorker();

    await worker.run(embedJob());

    expect(worker.useCase.execute).toHaveBeenCalledExactlyOnceWith({
      itemId: ITEM_ID,
      userId: USER_ID,
    });
  });

  it.each([
    ["no payload", undefined],
    ["a missing userId", { itemId: ITEM_ID }],
    ["an itemId that isn't a UUID", { itemId: "42", userId: USER_ID }],
  ])("fails a job with %s without retrying it", async (_case, data) => {
    const worker = embeddingWorker();

    await expect(worker.run({ name: EMBED_ITEM_JOB, data })).rejects.toBeInstanceOf(
      UnrecoverableError,
    );
    expect(worker.useCase.execute).not.toHaveBeenCalled();
  });

  it("lets a provider error through, so the job is retried", async () => {
    const worker = embeddingWorker();
    worker.useCase.execute.mockRejectedValueOnce(new Error("429 Too many requests"));

    const run = worker.run(embedJob());

    await expect(run).rejects.toThrow("429 Too many requests");
    await expect(run).rejects.not.toBeInstanceOf(UnrecoverableError);
  });

  it("keeps a finished job's payload as it is: it is only ids", async () => {
    const worker = embeddingWorker();
    const updateData = vi.fn(async () => {});

    await worker.run({ ...embedJob(), updateData });

    expect(updateData).not.toHaveBeenCalled();
  });

  it("logs every failed attempt, and nothing more, while BullMQ will retry the job", async () => {
    const worker = embeddingWorker();

    worker.fail(failedJob(1, false), new Error("429 Too many requests"));
    await vi.waitFor(() => expect(worker.logger.logs).toHaveLength(1));

    expect(worker.logger.logs).toEqual([
      {
        level: "error",
        bindings: { jobId: "42", jobName: EMBED_ITEM_JOB },
        fields: { attemptsMade: 1, attempts: 3, err: "Error", willRetry: true },
        msg: "job failed",
      },
    ]);
  });

  it("only logs, with the Item's id, once the job has failed for good: the Item stays Ready", async () => {
    const worker = embeddingWorker();

    worker.fail(failedJob(3, true), new Error("429 Too many requests"));
    await vi.waitFor(() => expect(worker.logger.logs).toHaveLength(2));

    expect(worker.logger.logs[1]).toEqual({
      level: "warn",
      bindings: { itemId: ITEM_ID },
      fields: {},
      msg: "embedding gave up; the Item stays Ready without new Embeddings",
    });
    expect(worker.useCase.execute).not.toHaveBeenCalled();
  });

  it("logs, rather than throws, when its final-failure log can't be written", async () => {
    const worker = embeddingWorker();
    const child = worker.logger.child.bind(worker.logger);
    vi.spyOn(worker.logger, "child").mockImplementation(((bindings: Record<string, unknown>) => {
      if ("itemId" in bindings) throw new Error("logger is gone");
      return child(bindings);
    }) as typeof worker.logger.child);

    worker.fail(failedJob(3, true), new Error("429 Too many requests"));
    await vi.waitFor(() => expect(worker.logger.logs).toHaveLength(2));

    expect(worker.logger.logs[1]).toEqual({
      level: "error",
      bindings: { jobId: "42", jobName: EMBED_ITEM_JOB },
      fields: { err: "Error" },
      msg: "couldn't log that embedding gave up",
    });
  });

  it("logs a failure BullMQ reports without its job", async () => {
    const worker = embeddingWorker();

    worker.fail(undefined, new Error("job stalled more than allowable limit"));
    await vi.waitFor(() => expect(worker.logger.logs).toHaveLength(1));

    expect(worker.logger.logs[0]).toEqual({
      level: "error",
      bindings: {},
      fields: { queue: ITEM_EMBEDDING_QUEUE, err: "Error" },
      msg: "a job on the queue failed, with no job",
    });
  });
});
