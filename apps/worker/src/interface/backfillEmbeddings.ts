import type { Container } from "inversify";
import { describeError, type Logger } from "@resonory/logger";
import type { BackfillEmbeddingsUseCase } from "@/application/use-cases/items/BackfillEmbeddingsUseCase";
import { WORKER_TOKENS } from "@/di/tokens";

/**
 * Runs the backfill command: queues the Items without Embeddings and logs how
 * many, never which or what they say. False when an error stopped it early.
 */
export async function backfillEmbeddings(container: Container): Promise<boolean> {
  const logger = container.get<Logger>(WORKER_TOKENS.Logger);
  const useCase = container.get<BackfillEmbeddingsUseCase>(WORKER_TOKENS.BackfillEmbeddingsUseCase);
  const result = await useCase.execute();

  switch (result.outcome) {
    case "finished": {
      const { queued, alreadyQueued } = result;
      logger.info(
        { queued, alreadyQueued },
        "the backfill is done; the embedding worker does the rest",
      );
      return true;
    }
    case "unconfigured":
      logger.warn({}, "embedding isn't configured; no Items were queued");
      return true;
    case "stopped": {
      const { queued, alreadyQueued, error } = result;
      logger.error(
        { queued, alreadyQueued, err: describeError(error) },
        "the backfill stopped early; run it again to queue the rest",
      );
      return false;
    }
  }
}
