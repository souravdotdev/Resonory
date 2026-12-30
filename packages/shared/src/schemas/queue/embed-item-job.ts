import { z } from "zod";

/**
 * The BullMQ queue Embed Item jobs wait on. The processing worker produces onto it
 * once an Item is Ready; the embedding worker consumes it.
 */
export const ITEM_EMBEDDING_QUEUE = "item-embedding";

/** The job that makes an Item's Embeddings, on the Item embedding queue. */
export const EMBED_ITEM_JOB = "embed-item";

/**
 * An Embed Item job's payload: which Item, and whose. Only ids travel through
 * Redis; the worker loads the Item's words itself.
 */
export const EmbedItemJobSchema = z.object({
  itemId: z.uuid(),
  userId: z.uuid(),
});

export type EmbedItemJob = z.infer<typeof EmbedItemJobSchema>;
