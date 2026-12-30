import "reflect-metadata";
import { S3Client } from "@aws-sdk/client-s3";
import type { Queue } from "bullmq";
import { Container } from "inversify";
import type { Logger } from "@resonory/logger";
import { FailItemUseCase } from "@/application/use-cases/items/FailItemUseCase";
import { ProcessItemUseCase } from "@/application/use-cases/items/ProcessItemUseCase";
import { SweepStuckItemsUseCase } from "@/application/use-cases/items/SweepStuckItemsUseCase";
import { bindCommon } from "@/di/commonBindings";
import { WORKER_TOKENS } from "@/di/tokens";
import type { IImageFetcher } from "@/domain/providers/IImageFetcher";
import type { IJsonFetcher } from "@/domain/providers/IJsonFetcher";
import type { IOEmbedProvider } from "@/domain/providers/IOEmbedProvider";
import type { IPageHeadParser } from "@/domain/providers/IPageHeadParser";
import type { IQueueProvider } from "@/domain/providers/IQueueProvider";
import type { ITextExtractor } from "@/domain/providers/ITextExtractor";
import type { IThumbnailResizer } from "@/domain/providers/IThumbnailResizer";
import type { IThumbnailStore } from "@/domain/providers/IThumbnailStore";
import type { IUrlFetcher } from "@/domain/providers/IUrlFetcher";
import { GuardedOEmbedProvider } from "@/infrastructure/http/GuardedOEmbedProvider";
import { HtmlPageParser } from "@/infrastructure/http/HtmlPageParser";
import { ReadabilityTextExtractor } from "@/infrastructure/http/ReadabilityTextExtractor";
import { SafeUrlFetcher } from "@/infrastructure/http/SafeUrlFetcher";
import { SharpThumbnailResizer } from "@/infrastructure/images/SharpThumbnailResizer";
import {
  BullMqQueueProvider,
  type ItemEmbeddingQueue,
  type ItemTaggingQueue,
} from "@/infrastructure/queue/BullMqQueueProvider";
import { itemEmbeddingQueue } from "@/infrastructure/queue/itemEmbeddingQueue";
import { itemProcessingQueue } from "@/infrastructure/queue/itemProcessingQueue";
import { itemTaggingQueue } from "@/infrastructure/queue/itemTaggingQueue";
import { s3StorageEnv } from "@/infrastructure/storage/s3StorageEnv";
import { S3ThumbnailStore } from "@/infrastructure/storage/S3ThumbnailStore";

/**
 * The processing worker's production container: the shared bindings plus the
 * page fetcher, parsers, Process Item, Fail Item and Sweep Stuck Items use cases and a producer onto
 * the Item tagging and Item embedding queues, with no AI client (see
 * `taggingContainer.ts` and `embeddingContainer.ts`).
 * Infrastructure lives for the process's life; use cases are built fresh for each job.
 */
export function createProcessingContainer(): Container {
  const container = new Container({ defaultScope: "Singleton" });

  // Built first, so it can be passed into bindThumbnailStore() below.
  const logger = bindCommon(container, "item-processing-worker");

  // The Item processing queue, held to register the repeating sweep job on it.
  container
    .bind<Pick<Queue, "upsertJobScheduler" | "close">>(WORKER_TOKENS.ItemProcessingQueue)
    .toConstantValue(itemProcessingQueue);
  // The queues produced onto: once an Item is Ready, Processing queues its AI tagging and its embedding.
  container
    .bind<ItemTaggingQueue>(WORKER_TOKENS.ItemTaggingQueue)
    .toConstantValue(itemTaggingQueue);
  container
    .bind<ItemEmbeddingQueue>(WORKER_TOKENS.ItemEmbeddingQueue)
    .toConstantValue(itemEmbeddingQueue);
  container
    .bind<IQueueProvider>(WORKER_TOKENS.QueueProvider)
    .to(BullMqQueueProvider)
    .inSingletonScope();
  // One SafeUrlFetcher serves the page fetch, the oEmbed lookup's JSON and
  // the Thumbnail image download, so all go through the same guard.
  container.bind<IUrlFetcher>(WORKER_TOKENS.UrlFetcher).to(SafeUrlFetcher).inSingletonScope();
  container.bind<IJsonFetcher>(WORKER_TOKENS.JsonFetcher).toService(WORKER_TOKENS.UrlFetcher);
  container
    .bind<IOEmbedProvider>(WORKER_TOKENS.OEmbedProvider)
    .to(GuardedOEmbedProvider)
    .inSingletonScope();
  container.bind<IImageFetcher>(WORKER_TOKENS.ImageFetcher).toService(WORKER_TOKENS.UrlFetcher);
  container
    .bind<IThumbnailResizer>(WORKER_TOKENS.ThumbnailResizer)
    .to(SharpThumbnailResizer)
    .inSingletonScope();
  container
    .bind<IPageHeadParser>(WORKER_TOKENS.PageHeadParser)
    .to(HtmlPageParser)
    .inSingletonScope();
  container
    .bind<ITextExtractor>(WORKER_TOKENS.TextExtractor)
    .to(ReadabilityTextExtractor)
    .inSingletonScope();
  // Without the S3 bucket there's no Thumbnail store, and Processing fetches no image.
  bindThumbnailStore(container, logger);
  container
    .bind<ProcessItemUseCase>(WORKER_TOKENS.ProcessItemUseCase)
    .to(ProcessItemUseCase)
    .inTransientScope();
  container
    .bind<FailItemUseCase>(WORKER_TOKENS.FailItemUseCase)
    .to(FailItemUseCase)
    .inTransientScope();
  container
    .bind<SweepStuckItemsUseCase>(WORKER_TOKENS.SweepStuckItemsUseCase)
    .to(SweepStuckItemsUseCase)
    .inTransientScope();

  // A future piece of job-processing business logic (e.g. a logging
  // ProcessItemUseCase) would receive a job-scoped logger via a short-lived
  // Inversify child container built per job, not a constructor-injected
  // WORKER_TOKENS.Logger:
  //
  //   const jobLogger = container.get<Logger>(WORKER_TOKENS.Logger).child({ itemId });
  //   const jobContainer = container.createChild();
  //   jobContainer.bind<Logger>(WORKER_TOKENS.Logger).toConstantValue(jobLogger);
  //   const useCase = jobContainer.get<ProcessItemUseCase>(WORKER_TOKENS.ProcessItemUseCase);
  //
  // createChild() only overrides the rebound token; every other binding
  // falls through unchanged. Not wired up here: nothing in ProcessItemUseCase
  // logs internally yet.

  return container;
}

/**
 * Binds the Thumbnail store, its S3 client and its bucket's name when the
 * `S3_*` settings are given; otherwise binds none and warns, so the worker
 * still runs, without Thumbnails. Some settings without the rest, or an
 * endpoint that isn't http(s), throws instead (`s3StorageEnv`).
 */
export function bindThumbnailStore(container: Container, logger: Pick<Logger, "warn">): void {
  const env = s3StorageEnv(process.env);
  if (!env) {
    logger.warn("S3 storage isn't configured; Items get no Thumbnails");
    return;
  }
  container.bind<S3Client>(WORKER_TOKENS.ThumbnailS3Client).toConstantValue(
    new S3Client({
      endpoint: env.endpoint,
      region: env.region,
      credentials: { accessKeyId: env.accessKeyId, secretAccessKey: env.secretAccessKey },
      forcePathStyle: env.forcePathStyle,
      // The SDK's default adds CRC32 checksums to every upload, which not every
      // S3-compatible store accepts; only send and check them where S3 requires one.
      requestChecksumCalculation: "WHEN_REQUIRED",
      responseChecksumValidation: "WHEN_REQUIRED",
    }),
  );
  container.bind<string>(WORKER_TOKENS.ThumbnailBucket).toConstantValue(env.bucket);
  container
    .bind<IThumbnailStore>(WORKER_TOKENS.ThumbnailStore)
    .to(S3ThumbnailStore)
    .inSingletonScope();
}
