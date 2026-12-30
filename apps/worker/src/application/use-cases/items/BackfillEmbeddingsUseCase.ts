import { inject, injectable, optional } from "inversify";
import type { BackfillEmbeddingsResult } from "@/application/dto/items/BackfillEmbeddingsResult";
import { WORKER_TOKENS } from "@/di/tokens";
import type { IEmbedder } from "@/domain/providers/IEmbedder";
import type { IQueueProvider } from "@/domain/providers/IQueueProvider";
import type { IEmbeddingRepository } from "@/domain/repositories/IEmbeddingRepository";

/** How many Items are read at a time: only their ids, never their words. */
export const ITEMS_PER_BATCH = 500;

export interface BackfillEmbeddingsInput {
  /** The most Items to queue in this run; without one, all of them. */
  limit?: number;
}

/**
 * Queues the embedding of every Item that should have Embeddings and doesn't:
 * those saved before there were any, those whose job ran out of attempts, and
 * those embedded only with an earlier model.
 *
 * It's safe to run again at any time: an Item that has its Embeddings isn't
 * found, and one whose job isn't finished is counted apart, never piling up jobs
 * (at most one more, after a job that's running now).
 * Without a provider configured it reads and queues nothing, since every job
 * would do nothing. A `limit` keeps one run from using up the provider's daily
 * allowance, which search by meaning shares; a later run goes on with the rest,
 * and an Item that already had a job uses up none of it. The first error stops it, as the next Item would meet it too.
 */
@injectable()
export class BackfillEmbeddingsUseCase {
  constructor(
    @inject(WORKER_TOKENS.EmbeddingRepository) private readonly embeddings: IEmbeddingRepository,
    @inject(WORKER_TOKENS.QueueProvider) private readonly queue: IQueueProvider,
    // Only whether there is one matters here: unbound without the EMBEDDING_* settings.
    @inject(WORKER_TOKENS.Embedder)
    @optional()
    private readonly embedder: IEmbedder | null = null,
  ) {}

  async execute({ limit }: BackfillEmbeddingsInput = {}): Promise<BackfillEmbeddingsResult> {
    if (!this.embedder) return { outcome: "unconfigured" };

    const counts = { queued: 0, alreadyQueued: 0 };
    try {
      let after: string | undefined;
      for (;;) {
        const batch = await this.embeddings.findUnembedded({ after, limit: ITEMS_PER_BATCH });
        if (batch.length === 0) return { outcome: "finished", ...counts };
        for (const item of batch) {
          const added = await this.queue.enqueueEmbedItem(item);
          counts[added ? "queued" : "alreadyQueued"] += 1;
          if (counts.queued === limit) return { outcome: "limited", ...counts };
        }
        after = batch.at(-1)!.itemId;
      }
    } catch (error) {
      return { outcome: "stopped", ...counts, error };
    }
  }
}
