import "reflect-metadata";
import type { JobsOptions } from "bullmq";
import { describe, expect, it, vi } from "vitest";
import { EMBED_ITEM_JOB, TAG_ITEM_JOB } from "@resonory/shared/schemas/queue";
import {
  BullMqQueueProvider,
  type ItemEmbeddingQueue,
  type ItemTaggingQueue,
} from "@/infrastructure/queue/BullMqQueueProvider";

const job = {
  itemId: "3b241101-e2bb-4255-8caf-4136c566a962",
  userId: "7f1c2b9e-1a2b-4c3d-8e9f-0a1b2c3d4e5f",
};

// Answers each add with the new job, as BullMQ does when nothing stops it.
const queueRecording = () =>
  ({
    add: vi.fn(async (_name: string, _data: unknown, opts: JobsOptions) => ({ id: opts.jobId })),
    close: vi.fn(async () => {}),
  }) satisfies ItemTaggingQueue & ItemEmbeddingQueue;

function providerRecording() {
  const tagging = queueRecording();
  const embedding = queueRecording();
  return { provider: new BullMqQueueProvider(tagging, embedding), tagging, embedding };
}

// Each follow-up job, the queue it belongs on and the one it must never reach.
describe.each([
  ["enqueueTagItem", TAG_ITEM_JOB, "tagging", "embedding"],
  ["enqueueEmbedItem", EMBED_ITEM_JOB, "embedding", "tagging"],
] as const)("the worker's BullMqQueueProvider, %s", (enqueue, name, own, other) => {
  it(`adds a ${name} job with the Item's and User's ids, on its own queue only`, async () => {
    const recording = providerRecording();

    await recording.provider[enqueue](job);

    expect(recording[own].add).toHaveBeenCalledExactlyOnceWith(name, job, expect.anything());
    expect(recording[other].add).not.toHaveBeenCalled();
  });

  it("retries 3 times with exponential backoff from 30 s, keeping the last 1000 done and 5000 failed jobs", async () => {
    const recording = providerRecording();

    await recording.provider[enqueue](job);

    expect(recording[own].add).toHaveBeenCalledWith(
      expect.anything(),
      expect.anything(),
      expect.objectContaining({
        attempts: 3,
        backoff: { type: "exponential", delay: 30_000 },
        removeOnComplete: 1000,
        removeOnFail: 5000,
      }),
    );
  });

  it("refuses a payload the worker couldn't read, without adding it", async () => {
    const recording = providerRecording();

    await expect(recording.provider[enqueue]({ ...job, itemId: "item-1" })).rejects.toThrow();
    expect(recording[own].add).not.toHaveBeenCalled();
  });
});

describe("the worker's BullMqQueueProvider, queueing an Item's embedding twice", () => {
  it("keeps one unfinished job per Item, under a job id of its own each time", async () => {
    const { provider, embedding } = providerRecording();

    await provider.enqueueEmbedItem(job);
    await provider.enqueueEmbedItem(job);

    const [first, second] = embedding.add.mock.calls.map(([, , opts]) => opts);
    // BullMQ lets go of this once the job is done or out of attempts, so the Item can be queued again.
    // While the job runs, having maybe read the Item's old words, BullMQ keeps the latest one to run after it.
    const deduplication = { id: job.itemId, keepLastIfActive: true };
    expect(first!.deduplication).toEqual(deduplication);
    expect(second!.deduplication).toEqual(deduplication);
    // A job id naming the Item would stop it being queued for as long as a finished job is kept.
    expect(first!.jobId).not.toEqual(second!.jobId);
  });

  it("says whether it queued a job, or one was already unfinished", async () => {
    const { provider, embedding } = providerRecording();

    expect(await provider.enqueueEmbedItem(job)).toBe(true);
    // BullMQ answers with the job that's already there.
    embedding.add.mockResolvedValueOnce({ id: "the-earlier-job" });
    expect(await provider.enqueueEmbedItem(job)).toBe(false);
  });
});
