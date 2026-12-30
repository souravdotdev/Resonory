import { parseArgs } from "node:util";
import type { Container } from "inversify";
import { describeError, type Logger } from "@resonory/logger";
import type {
  BackfillEmbeddingsInput,
  BackfillEmbeddingsUseCase,
} from "@/application/use-cases/items/BackfillEmbeddingsUseCase";
import { WORKER_TOKENS } from "@/di/tokens";
import { positiveInteger } from "@/infrastructure/queue/envSettings";

/**
 * The backfill command's options from its arguments: `--limit <Items>`. Anything
 * else throws, since a mistyped limit that was ignored would queue every Item.
 */
export function backfillOptions(args: string[]): BackfillEmbeddingsInput {
  const { values } = parseArgs({ args, options: { limit: { type: "string" } } });
  if (values.limit === undefined) return { limit: undefined };
  const limit = positiveInteger.safeParse(values.limit);
  if (!limit.success) throw new Error("--limit must be a positive whole number");
  return { limit: limit.data };
}

/**
 * Runs the backfill command: queues the Items without Embeddings and logs how
 * many, never which or what they say. False when an error stopped it early.
 */
export async function backfillEmbeddings(
  container: Container,
  options: BackfillEmbeddingsInput,
): Promise<boolean> {
  const logger = container.get<Logger>(WORKER_TOKENS.Logger);
  const useCase = container.get<BackfillEmbeddingsUseCase>(WORKER_TOKENS.BackfillEmbeddingsUseCase);
  const result = await useCase.execute(options);

  switch (result.outcome) {
    case "finished": {
      const { queued, alreadyQueued } = result;
      logger.info(
        { queued, alreadyQueued },
        "the backfill is done; the embedding worker does the rest",
      );
      return true;
    }
    case "limited": {
      const { queued, alreadyQueued } = result;
      logger.info(
        { queued, alreadyQueued },
        "the backfill reached its limit; run it again later for any Items left",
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
