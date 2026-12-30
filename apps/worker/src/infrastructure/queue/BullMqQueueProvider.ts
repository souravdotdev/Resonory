import { randomUUID } from "node:crypto";
import type { JobsOptions } from "bullmq";
import { inject, injectable } from "inversify";
import {
  EMBED_ITEM_JOB,
  type EmbedItemJob,
  EmbedItemJobSchema,
  TAG_ITEM_JOB,
  type TagItemJob,
  TagItemJobSchema,
} from "@resonory/shared/schemas/queue";
import { WORKER_TOKENS } from "@/di/tokens";
import type { FollowUpRequest, IQueueProvider } from "@/domain/providers/IQueueProvider";

/**
 * The part of a BullMQ `Queue` the processing worker uses for its follow-up
 * jobs: the provider adds them, and the worker's shutdown
 * (`src/itemProcessing.ts`) closes it. The processing container binds the
 * production queues to it, which checks the real ones fit.
 */
interface FollowUpQueue<Job> {
  add(name: string, data: Job, opts: JobsOptions): Promise<{ id?: string }>;
  close(): Promise<void>;
}

/** The Item tagging queue, taking Tag Item jobs. */
export type ItemTaggingQueue = FollowUpQueue<TagItemJob>;

/** The Item embedding queue, taking Embed Item jobs. */
export type ItemEmbeddingQueue = FollowUpQueue<EmbedItemJob>;

// A failing model is retried twice more, 30 s then 60 s later: long enough for a
// per-minute rate limit to reset. Finished jobs are trimmed like Process Item
// jobs (docs/queue.md).
const FOLLOW_UP_OPTIONS: JobsOptions = {
  attempts: 3,
  backoff: { type: "exponential", delay: 30_000 },
  removeOnComplete: 1000,
  removeOnFail: 5000,
};

/** Enqueues the worker's own follow-up work as BullMQ jobs, each kind on its own queue. */
@injectable()
export class BullMqQueueProvider implements IQueueProvider {
  constructor(
    @inject(WORKER_TOKENS.ItemTaggingQueue) private readonly tagging: ItemTaggingQueue,
    @inject(WORKER_TOKENS.ItemEmbeddingQueue) private readonly embedding: ItemEmbeddingQueue,
  ) {}

  // Each payload is parsed here, so one its processor would refuse never reaches Redis.

  async enqueueTagItem({ itemId, userId }: FollowUpRequest): Promise<void> {
    const payload = TagItemJobSchema.parse({ itemId, userId });
    await this.tagging.add(TAG_ITEM_JOB, payload, FOLLOW_UP_OPTIONS);
  }

  async enqueueEmbedItem({ itemId, userId }: FollowUpRequest): Promise<boolean> {
    const payload = EmbedItemJobSchema.parse({ itemId, userId });
    // BullMQ frees the deduplication id once the job is done or out of attempts,
    // so the Item can then be queued again. A job id naming the Item couldn't do
    // this: finished jobs are kept, and would go on blocking it.
    //
    // A running job may have read the Item before the words this one is about were
    // written, so BullMQ keeps this one (`keepLastIfActive`: only the latest) and
    // adds it once that job is done or out of attempts. A job that's waiting or
    // between attempts has yet to read the Item, so this one is dropped.
    const jobId = randomUUID();
    const job = await this.embedding.add(EMBED_ITEM_JOB, payload, {
      ...FOLLOW_UP_OPTIONS,
      jobId,
      deduplication: { id: itemId, keepLastIfActive: true },
    });
    // When the Item already has an unfinished job, BullMQ answers with that one's id, kept or dropped.
    return job.id === jobId;
  }
}
