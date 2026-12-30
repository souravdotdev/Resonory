import { UnrecoverableError } from "bullmq";
import type { Container } from "inversify";
import { z } from "zod";
import { EmbedItemJobSchema } from "@resonory/shared/schemas/queue";
import type { Logger } from "@resonory/logger";
import type { EmbedItemUseCase } from "@/application/use-cases/items/EmbedItemUseCase";
import { WORKER_TOKENS } from "@/di/tokens";

/**
 * Runs an Embed Item job: checks its payload, then embeds the Item. A malformed
 * payload can never succeed, so it fails without a retry; any error from the
 * embedding itself (the provider's first) propagates, so BullMQ retries the job.
 * Only how many Embeddings the Item has, and how many are passages, is logged,
 * never its words.
 */
export async function embedItem(container: Container, data: unknown): Promise<void> {
  const payload = EmbedItemJobSchema.safeParse(data);
  if (!payload.success) {
    throw new UnrecoverableError(`Invalid Embed Item payload:\n${z.prettifyError(payload.error)}`);
  }

  const logger = container.get<Logger>(WORKER_TOKENS.Logger).child({ itemId: payload.data.itemId });

  const useCase = container.get<EmbedItemUseCase>(WORKER_TOKENS.EmbedItemUseCase);
  const result = await useCase.execute(payload.data);

  switch (result.outcome) {
    case "embedded":
      logger.info({ embeddings: result.embeddings, passages: result.passages }, "Item is embedded");
      break;
    case "empty":
      logger.info({}, "Item has no words to embed");
      break;
    case "unconfigured":
      logger.info({}, "Embedding isn't configured; the Item gets no Embeddings");
      break;
    case "missing":
      logger.info({}, "Item no longer exists; nothing to embed");
      break;
  }
}
