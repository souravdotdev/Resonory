import "reflect-metadata";
import { describe, expect, it, vi } from "vitest";
import {
  BackfillEmbeddingsUseCase,
  ITEMS_PER_BATCH,
} from "@/application/use-cases/items/BackfillEmbeddingsUseCase";
import type { ItemRef } from "@/domain/entities/Item";
import type { IEmbedder } from "@/domain/providers/IEmbedder";
import type { FollowUpRequest, IQueueProvider } from "@/domain/providers/IQueueProvider";
import type {
  BatchOfItems,
  IEmbeddingRepository,
} from "@/domain/repositories/IEmbeddingRepository";

const refOf = (n: number): ItemRef => ({
  itemId: `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`,
  userId: `7f1c2b9e-1a2b-4c3d-8e9f-${String(n % 2).padStart(12, "0")}`,
});
const refs = (count: number) => Array.from({ length: count }, (_, n) => refOf(n + 1));

const EMBEDDER: IEmbedder = { embed: vi.fn(async () => []) };

// Items without Embeddings, in id order, and an Item embedding queue that keeps one unfinished job each.
function setup(unembedded: ItemRef[], { unfinished = [] as ItemRef[] } = {}) {
  const jobs = new Set(unfinished.map(({ itemId }) => itemId));
  const embeddings = {
    replaceForItem: vi.fn(async () => true),
    findUnembedded: vi.fn(async ({ after, limit }: BatchOfItems) =>
      unembedded.filter(({ itemId }) => after === undefined || itemId > after).slice(0, limit),
    ),
  } satisfies IEmbeddingRepository;
  const queue = {
    enqueueTagItem: vi.fn(async () => {}),
    enqueueEmbedItem: vi.fn(async ({ itemId }: FollowUpRequest) => {
      if (jobs.has(itemId)) return false;
      jobs.add(itemId);
      return true;
    }),
  } satisfies IQueueProvider;
  const backfill = (embedder: IEmbedder | null = EMBEDDER, limit?: number) =>
    new BackfillEmbeddingsUseCase(embeddings, queue, embedder).execute({ limit });
  return { embeddings, queue, jobs, backfill };
}

describe("BackfillEmbeddingsUseCase", () => {
  it("queues the embedding of every Item without one, for its own User", async () => {
    const { queue, backfill } = setup(refs(3));

    const result = await backfill();

    expect(result).toEqual({ outcome: "finished", queued: 3, alreadyQueued: 0 });
    expect(queue.enqueueEmbedItem.mock.calls).toEqual([[refOf(1)], [refOf(2)], [refOf(3)]]);
    expect(queue.enqueueTagItem).not.toHaveBeenCalled();
  });

  it("queues nothing once every Item is embedded", async () => {
    const { queue, backfill } = setup([]);

    expect(await backfill()).toEqual({ outcome: "finished", queued: 0, alreadyQueued: 0 });
    expect(queue.enqueueEmbedItem).not.toHaveBeenCalled();
  });

  it("works through more Items than fit in a batch, each once, a batch at a time", async () => {
    const count = 2 * ITEMS_PER_BATCH + 1;
    const { embeddings, queue, jobs, backfill } = setup(refs(count));

    expect(await backfill()).toEqual({ outcome: "finished", queued: count, alreadyQueued: 0 });

    expect(jobs.size).toBe(count);
    expect(queue.enqueueEmbedItem).toHaveBeenCalledTimes(count);
    for (const [batch] of embeddings.findUnembedded.mock.calls) {
      expect(batch.limit).toBe(ITEMS_PER_BATCH);
    }
  });

  it("counts an Item whose job isn't finished apart, so a second run queues nothing twice", async () => {
    const { jobs, backfill } = setup(refs(3), { unfinished: [refOf(2)] });

    expect(await backfill()).toEqual({ outcome: "finished", queued: 2, alreadyQueued: 1 });
    expect(await backfill()).toEqual({ outcome: "finished", queued: 0, alreadyQueued: 3 });
    expect(jobs.size).toBe(3);
  });

  it("stops once it has queued as many Items as its limit, and a later run goes on", async () => {
    const { queue, jobs, backfill } = setup(refs(5), { unfinished: [refOf(1)] });

    // An Item that already had a job uses up none of the limit.
    expect(await backfill(EMBEDDER, 2)).toEqual({
      outcome: "limited",
      queued: 2,
      alreadyQueued: 1,
    });
    expect(queue.enqueueEmbedItem.mock.calls).toEqual([[refOf(1)], [refOf(2)], [refOf(3)]]);

    expect(await backfill(EMBEDDER, 10)).toMatchObject({ outcome: "finished", queued: 2 });
    expect(jobs.size).toBe(5);
  });

  it("reads and queues nothing when embedding isn't configured", async () => {
    const { embeddings, queue, backfill } = setup(refs(3));

    expect(await backfill(null)).toEqual({ outcome: "unconfigured" });
    expect(embeddings.findUnembedded).not.toHaveBeenCalled();
    expect(queue.enqueueEmbedItem).not.toHaveBeenCalled();
  });

  it("stops at a queue error, handing it back with how many Items it had queued", async () => {
    const { queue, jobs, backfill } = setup(refs(5), { unfinished: [refOf(1)] });
    const failure = new Error("Redis is down");
    queue.enqueueEmbedItem.mockImplementation(async ({ itemId }) => {
      if (itemId === refOf(4).itemId) throw failure;
      return !jobs.has(itemId);
    });

    expect(await backfill()).toEqual({
      outcome: "stopped",
      queued: 2,
      alreadyQueued: 1,
      error: failure,
    });
    expect(queue.enqueueEmbedItem).toHaveBeenCalledTimes(4);
  });

  it("stops at a database error, handing it back with how many Items it had queued", async () => {
    const { embeddings, backfill } = setup(refs(ITEMS_PER_BATCH + 1));
    const failure = new Error("Postgres is down");
    embeddings.findUnembedded
      .mockResolvedValueOnce(refs(ITEMS_PER_BATCH))
      .mockRejectedValueOnce(failure);

    expect(await backfill()).toEqual({
      outcome: "stopped",
      queued: ITEMS_PER_BATCH,
      alreadyQueued: 0,
      error: failure,
    });
  });
});
