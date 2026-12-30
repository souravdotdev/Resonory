import { Queue } from "bullmq";
import { redisConnection } from "@resonory/db/redis";
import { ITEM_EMBEDDING_QUEUE } from "@resonory/shared/schemas/queue";

/**
 * The BullMQ Item embedding queue the processing worker produces onto (Embed
 * Item jobs), on the shared Redis connection. Built at import, like
 * `itemTaggingQueue`, so only the container imports it.
 */
export const itemEmbeddingQueue = new Queue(ITEM_EMBEDDING_QUEUE, { connection: redisConnection });
