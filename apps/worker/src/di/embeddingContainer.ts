import "reflect-metadata";
import OpenAI from "openai";
import { Container } from "inversify";
import type { Logger } from "@resonory/logger";
import { EmbedItemUseCase } from "@/application/use-cases/items/EmbedItemUseCase";
import { bindCommon } from "@/di/commonBindings";
import { WORKER_TOKENS } from "@/di/tokens";
import type { IEmbedder } from "@/domain/providers/IEmbedder";
import type { IEmbeddingRepository } from "@/domain/repositories/IEmbeddingRepository";
import { embeddingEnv } from "@/infrastructure/ai/embeddingEnv";
import { OpenAiCompatibleEmbedder } from "@/infrastructure/ai/OpenAiCompatibleEmbedder";
import { DrizzleEmbeddingRepository } from "@/infrastructure/repositories/DrizzleEmbeddingRepository";

/**
 * The embedding worker's production container: the shared bindings plus the
 * Embed Item use case, its embedder and the Embeddings' repository. No page
 * fetcher, parsers or queue producer: it holds only what embedding uses.
 */
export function createEmbeddingContainer(): Container {
  const container = new Container({ defaultScope: "Singleton" });
  const logger = bindCommon(container, "item-embedding-worker");

  container
    .bind<IEmbeddingRepository>(WORKER_TOKENS.EmbeddingRepository)
    .to(DrizzleEmbeddingRepository)
    .inSingletonScope();

  // Without the embedding settings there's no embedder, and every Embed Item job skips its Item.
  const configured = embedder(logger);
  if (configured) container.bind<IEmbedder>(WORKER_TOKENS.Embedder).toConstantValue(configured);

  container
    .bind<EmbedItemUseCase>(WORKER_TOKENS.EmbedItemUseCase)
    .to(EmbedItemUseCase)
    .inTransientScope();

  return container;
}

/**
 * The embedding model behind the configured endpoint (Cloudflare Workers AI)
 * when `EMBEDDING_API_KEY` and `EMBEDDING_BASE_URL` are set; otherwise none, so
 * the worker still runs, without embedding. One without the other throws
 * (`embeddingEnv`). Retries are BullMQ's (the Embed Item job's backoff), not the
 * client's.
 */
export function embedder(logger: Pick<Logger, "info">): IEmbedder | null {
  const env = embeddingEnv(process.env);
  if (!env) {
    logger.info("Embedding isn't configured; Items get no Embeddings");
    return null;
  }
  const client = new OpenAI({
    apiKey: env.apiKey,
    baseURL: env.baseUrl,
    maxRetries: 0,
    // Each call holds one of this worker's job slots, so a hung model is cut off
    // fast and BullMQ's retries (30 s, then 60 s later) cover the rest. A long Item
    // takes a few calls, each with its own 10 s; the job renews its lock meanwhile.
    timeout: 10_000,
  });
  return new OpenAiCompatibleEmbedder(client);
}
