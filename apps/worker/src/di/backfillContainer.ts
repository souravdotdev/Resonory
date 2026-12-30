import "reflect-metadata";
import { Queue } from "bullmq";
import { Container } from "inversify";
import type { Redis } from "ioredis";
import { createLogger, type Logger } from "@resonory/logger";
import { ITEM_EMBEDDING_QUEUE, ITEM_TAGGING_QUEUE } from "@resonory/shared/schemas/queue";
import { BackfillEmbeddingsUseCase } from "@/application/use-cases/items/BackfillEmbeddingsUseCase";
import { embedder } from "@/di/embeddingContainer";
import { WORKER_TOKENS } from "@/di/tokens";
import type { IEmbedder } from "@/domain/providers/IEmbedder";
import type { IQueueProvider } from "@/domain/providers/IQueueProvider";
import type { IEmbeddingRepository } from "@/domain/repositories/IEmbeddingRepository";
import type { Database } from "@/infrastructure/database/Database";
import { db } from "@/infrastructure/database/db";
import {
  BullMqQueueProvider,
  type ItemEmbeddingQueue,
  type ItemTaggingQueue,
} from "@/infrastructure/queue/BullMqQueueProvider";
import { failFastRedis } from "@/infrastructure/queue/failFastRedis";
import { DrizzleEmbeddingRepository } from "@/infrastructure/repositories/DrizzleEmbeddingRepository";

/**
 * The backfill command's production container: the Embeddings' repository, the
 * queues and the use case. It doesn't take the workers' shared bindings, because
 * their Redis connection never gives up and a command has to end (`failFastRedis`).
 */
export function createBackfillContainer(): Container {
  const container = new Container({ defaultScope: "Singleton" });
  const logger = createLogger({ name: "embedding-backfill" });
  container.bind<Logger>(WORKER_TOKENS.Logger).toConstantValue(logger);
  // Never called here: whether it's configured decides whether to queue anything.
  const configured = embedder(logger);
  if (configured) container.bind<IEmbedder>(WORKER_TOKENS.Embedder).toConstantValue(configured);

  container.bind<Database>(WORKER_TOKENS.Database).toConstantValue(db);
  container
    .bind<IEmbeddingRepository>(WORKER_TOKENS.EmbeddingRepository)
    .to(DrizzleEmbeddingRepository)
    .inSingletonScope();

  container.bind<Redis>(WORKER_TOKENS.RedisConnection).toConstantValue(failFastRedis);
  // The queue provider takes both queues; the backfill only adds to the embedding one.
  container
    .bind<ItemTaggingQueue>(WORKER_TOKENS.ItemTaggingQueue)
    .toConstantValue(failFastQueue(ITEM_TAGGING_QUEUE));
  container
    .bind<ItemEmbeddingQueue>(WORKER_TOKENS.ItemEmbeddingQueue)
    .toConstantValue(failFastQueue(ITEM_EMBEDDING_QUEUE));
  container
    .bind<IQueueProvider>(WORKER_TOKENS.QueueProvider)
    .to(BullMqQueueProvider)
    .inSingletonScope();

  container
    .bind<BackfillEmbeddingsUseCase>(WORKER_TOKENS.BackfillEmbeddingsUseCase)
    .to(BackfillEmbeddingsUseCase)
    .inTransientScope();
  return container;
}

function failFastQueue(name: string): Queue {
  const queue = new Queue(name, { connection: failFastRedis });
  // BullMQ prints every failed try to connect when nothing listens. The command
  // logs the error once, when the queue gives up.
  queue.on("error", () => {});
  return queue;
}
