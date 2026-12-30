// Before anything that declares a decorated class.
import "reflect-metadata";
import type { Redis } from "ioredis";
import { pgClient } from "@resonory/db/client";
import { createBackfillContainer } from "@/di/backfillContainer";
import { WORKER_TOKENS } from "@/di/tokens";
import type {
  ItemEmbeddingQueue,
  ItemTaggingQueue,
} from "@/infrastructure/queue/BullMqQueueProvider";
import { backfillEmbeddings, backfillOptions } from "@/interface/backfillEmbeddings";

// An operator's command, not a worker: it queues the Items without Embeddings and
// ends (docs/queue.md, "Backfilling Embeddings"). The embedding worker does the rest.
// A wrong option stops it here, before anything is queued.
const options = backfillOptions(process.argv.slice(2));
const container = createBackfillContainer();

try {
  if (!(await backfillEmbeddings(container, options))) process.exitCode = 1;
} finally {
  // Whatever is still open would keep the process running. After an error Redis may
  // already be gone, so a queue that can't close doesn't stop the others.
  await Promise.allSettled([
    container.get<ItemTaggingQueue>(WORKER_TOKENS.ItemTaggingQueue).close(),
    container.get<ItemEmbeddingQueue>(WORKER_TOKENS.ItemEmbeddingQueue).close(),
  ]);
  container.get<Redis>(WORKER_TOKENS.RedisConnection).disconnect();
  await pgClient.end({ timeout: 5 });
}
