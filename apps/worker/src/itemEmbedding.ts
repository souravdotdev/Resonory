// Before anything that declares a decorated class.
import "reflect-metadata";
import type { Redis } from "ioredis";
import { ITEM_EMBEDDING_QUEUE } from "@resonory/shared/schemas/queue";
import type { Logger } from "@resonory/logger";
import { createEmbeddingContainer } from "@/di/embeddingContainer";
import { WORKER_TOKENS } from "@/di/tokens";
import { describeWorkerLimits, workerLimitsEnv } from "@/infrastructure/queue/workerLimitsEnv";
import { createItemEmbeddingWorker } from "@/interface/itemEmbeddingWorker";
import { startWorker } from "@/startWorker";

// The embedding worker consumes the Item embedding queue until it's told to stop,
// separately from the processing and tagging workers. Postgres connects lazily, on
// the first query a job makes.
// An invalid ITEM_EMBEDDING_* value stops the worker here, before it connects to anything.
const limits = workerLimitsEnv(process.env, "ITEM_EMBEDDING");
const container = createEmbeddingContainer();
const logger = container.get<Logger>(WORKER_TOKENS.Logger);
const redis = container.get<Redis>(WORKER_TOKENS.RedisConnection);

logger.info(describeWorkerLimits(limits), "worker settings");

await startWorker({
  logger,
  redis,
  queue: ITEM_EMBEDDING_QUEUE,
  createWorker: () => createItemEmbeddingWorker(container, redis, limits),
});
