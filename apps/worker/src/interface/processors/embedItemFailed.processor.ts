import type { Container } from "inversify";
import { EmbedItemJobSchema } from "@resonory/shared/schemas/queue";
import type { Logger } from "@resonory/logger";
import { WORKER_TOKENS } from "@/di/tokens";

/**
 * Runs after an Embed Item job's last attempt failed: only logs it, with the
 * Item's id. The Item was already Ready and stays so, with whatever Embeddings
 * it had before; like AI tagging, embedding never marks an Item Failed. The
 * failure itself (its error) is logged by the `failed` handler on every attempt.
 */
export async function embedItemFailed(container: Container, data: unknown): Promise<void> {
  const payload = EmbedItemJobSchema.safeParse(data);
  if (!payload.success) return;

  container
    .get<Logger>(WORKER_TOKENS.Logger)
    .child({ itemId: payload.data.itemId })
    .warn({}, "embedding gave up; the Item stays Ready without new Embeddings");
}
