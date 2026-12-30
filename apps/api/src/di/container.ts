import "reflect-metadata";
import { S3Client } from "@aws-sdk/client-s3";
import { Container } from "inversify";
import OpenAI from "openai";
import { createLogger, type Logger } from "@resonory/logger";
import { AdmitSignInUseCase } from "@/application/use-cases/auth/AdmitSignInUseCase";
import { CreateApiKeyUseCase } from "@/application/use-cases/auth/CreateApiKeyUseCase";
import { ListApiKeysUseCase } from "@/application/use-cases/auth/ListApiKeysUseCase";
import { RequireApiKeyScopeUseCase } from "@/application/use-cases/auth/RequireApiKeyScopeUseCase";
import { RevokeApiKeyUseCase } from "@/application/use-cases/auth/RevokeApiKeyUseCase";
import { GetMeUseCase } from "@/application/use-cases/auth/GetMeUseCase";
import { ResolveSignedInUserUseCase } from "@/application/use-cases/auth/ResolveSignedInUserUseCase";
import { DeleteItemUseCase } from "@/application/use-cases/items/DeleteItemUseCase";
import { GetItemUseCase } from "@/application/use-cases/items/GetItemUseCase";
import { ListItemsUseCase } from "@/application/use-cases/items/ListItemsUseCase";
import { SaveItemUseCase } from "@/application/use-cases/items/SaveItemUseCase";
import { SearchItemsUseCase } from "@/application/use-cases/items/SearchItemsUseCase";
import { TagItemUseCase } from "@/application/use-cases/tags/TagItemUseCase";
import { ListTagsUseCase } from "@/application/use-cases/tags/ListTagsUseCase";
import { UntagItemUseCase } from "@/application/use-cases/tags/UntagItemUseCase";
import { TOKENS } from "@/di/tokens";
import type { IApiKeyProvider } from "@/domain/providers/IApiKeyProvider";
import type { IEmbedder } from "@/domain/providers/IEmbedder";
import type { IQueueProvider } from "@/domain/providers/IQueueProvider";
import type { ISessionProvider } from "@/domain/providers/ISessionProvider";
import type { IThumbnailStore } from "@/domain/providers/IThumbnailStore";
import type { IThumbnailUrlProvider } from "@/domain/providers/IThumbnailUrlProvider";
import type { IEmbeddingRepository } from "@/domain/repositories/IEmbeddingRepository";
import type { IItemRepository } from "@/domain/repositories/IItemRepository";
import type { ITagRepository } from "@/domain/repositories/ITagRepository";
import type { IUserRepository } from "@/domain/repositories/IUserRepository";
import { env, type EmbeddingEnv, type Env, type S3StorageEnv } from "@/env";
import { OpenAiCompatibleEmbedder } from "@/infrastructure/ai/OpenAiCompatibleEmbedder";
import {
  BetterAuthApiKeyProvider,
  type ApiKeyApi,
} from "@/infrastructure/auth/BetterAuthApiKeyProvider";
import {
  BetterAuthSessionProvider,
  type SessionApi,
} from "@/infrastructure/auth/BetterAuthSessionProvider";
import { createAuth, type Auth } from "@/infrastructure/auth/createAuth";
import type { Database } from "@/infrastructure/database/Database";
import { db } from "@/infrastructure/database/db";
import {
  BullMqQueueProvider,
  type ItemProcessingQueue,
} from "@/infrastructure/queue/BullMqQueueProvider";
import { itemProcessingQueue } from "@/infrastructure/queue/itemProcessingQueue";
import { DrizzleEmbeddingRepository } from "@/infrastructure/repositories/DrizzleEmbeddingRepository";
import { DrizzleItemRepository } from "@/infrastructure/repositories/DrizzleItemRepository";
import { DrizzleTagRepository } from "@/infrastructure/repositories/DrizzleTagRepository";
import { DrizzleUserRepository } from "@/infrastructure/repositories/DrizzleUserRepository";
import { S3ThumbnailStore } from "@/infrastructure/storage/S3ThumbnailStore";
import { S3ThumbnailUrlProvider } from "@/infrastructure/storage/S3ThumbnailUrlProvider";
import { ApiKeysController } from "@/interface/controllers/ApiKeysController";
import { ItemsController } from "@/interface/controllers/ItemsController";
import { MeController } from "@/interface/controllers/MeController";
import { TagsController } from "@/interface/controllers/TagsController";
import { rateLimitRedis } from "@/rate-limit-redis";
import type { RateLimitRedis } from "@/rate-limit-store";

/**
 * The production container: the only place concrete classes are built and
 * bound to their tokens. Infrastructure and controllers are singletons for the
 * process's life; use cases are built fresh each time they're asked for.
 */
export function createContainer(): Container {
  const container = new Container({ defaultScope: "Singleton" });

  container.bind<Env>(TOKENS.Env).toConstantValue(env);
  container.bind<Database>(TOKENS.Database).toConstantValue(db);
  const logger = createLogger({ name: "api" });
  container.bind<Logger>(TOKENS.Logger).toConstantValue(logger);
  container.bind<RateLimitRedis>(TOKENS.RateLimitRedis).toConstantValue(rateLimitRedis);
  container
    .bind<ItemProcessingQueue>(TOKENS.ItemProcessingQueue)
    .toConstantValue(itemProcessingQueue);

  container
    .bind<IUserRepository>(TOKENS.UserRepository)
    .to(DrizzleUserRepository)
    .inSingletonScope();
  container
    .bind<IItemRepository>(TOKENS.ItemRepository)
    .to(DrizzleItemRepository)
    .inSingletonScope();
  container.bind<ITagRepository>(TOKENS.TagRepository).to(DrizzleTagRepository).inSingletonScope();
  container
    .bind<IEmbeddingRepository>(TOKENS.EmbeddingRepository)
    .to(DrizzleEmbeddingRepository)
    .inSingletonScope();
  container.bind<IQueueProvider>(TOKENS.QueueProvider).to(BullMqQueueProvider).inSingletonScope();

  // Without Thumbnail storage there's no Thumbnail provider, and Item cards carry no Thumbnail;
  // nor a Thumbnail store, and Item deletion skips the Thumbnail object. env.ts gives the S3
  // settings as one value, or null when none is set (it refuses a partial configuration).
  const { s3Storage } = env;
  if (s3Storage) {
    container
      .bind<S3Client>(TOKENS.ThumbnailS3Client)
      .toDynamicValue(() => thumbnailS3Client(s3Storage, s3Storage.endpoint))
      .inSingletonScope();
    // Links are signed for the browser, so at the public endpoint when it differs.
    if (s3Storage.publicEndpoint === s3Storage.endpoint) {
      container.bind<S3Client>(TOKENS.ThumbnailSigningS3Client).toService(TOKENS.ThumbnailS3Client);
    } else {
      container
        .bind<S3Client>(TOKENS.ThumbnailSigningS3Client)
        .toDynamicValue(() => thumbnailS3Client(s3Storage, s3Storage.publicEndpoint))
        .inSingletonScope();
    }
    container.bind<string>(TOKENS.ThumbnailBucket).toConstantValue(s3Storage.bucket);
    container
      .bind<IThumbnailUrlProvider>(TOKENS.ThumbnailUrlProvider)
      .to(S3ThumbnailUrlProvider)
      .inSingletonScope();
    container.bind<IThumbnailStore>(TOKENS.ThumbnailStore).to(S3ThumbnailStore).inSingletonScope();
  } else {
    // Storage is optional, so leaving it off is easy to miss; say so once, at boot.
    logger.warn(
      "Thumbnail storage (S3_*) isn't configured; Item cards get no Thumbnails, and Item deletion leaves Thumbnail objects behind",
    );
  }

  // Without the embedding settings there's no embedder, and a search by meaning finds nothing.
  // env.ts gives them as one value, or null (it refuses one without the other).
  if (env.embedding) {
    container.bind<IEmbedder>(TOKENS.Embedder).toConstantValue(embedder(env.embedding));
  } else {
    logger.info("Embedding isn't configured; search by meaning finds nothing");
  }

  container
    .bind<Auth>(TOKENS.Auth)
    .toDynamicValue((context) => {
      const config = context.get<Env>(TOKENS.Env);
      return createAuth(
        context.get<Database>(TOKENS.Database),
        {
          secret: config.BETTER_AUTH_SECRET,
          baseURL: config.BETTER_AUTH_URL,
          webOrigin: config.WEB_ORIGIN,
          google: { clientId: config.GOOGLE_CLIENT_ID, clientSecret: config.GOOGLE_CLIENT_SECRET },
          cookieDomain: config.AUTH_COOKIE_DOMAIN,
        },
        {
          // The session-create hook runs a fresh AdmitSignInUseCase for every sign-in.
          admitSignIn: {
            execute: (input) =>
              container.get<AdmitSignInUseCase>(TOKENS.AdmitSignInUseCase).execute(input),
          },
        },
        // BetterAuthSessionProvider takes this instance for its get-session, and
        // BetterAuthApiKeyProvider for its create-key.
      ) satisfies { api: SessionApi & ApiKeyApi };
    })
    .inSingletonScope();

  container
    .bind<ISessionProvider>(TOKENS.SessionProvider)
    .to(BetterAuthSessionProvider)
    .inSingletonScope();

  container
    .bind<IApiKeyProvider>(TOKENS.ApiKeyProvider)
    .to(BetterAuthApiKeyProvider)
    .inSingletonScope();

  container.bind(TOKENS.CreateApiKeyUseCase).to(CreateApiKeyUseCase).inTransientScope();
  container.bind(TOKENS.ListApiKeysUseCase).to(ListApiKeysUseCase).inTransientScope();
  container.bind(TOKENS.RevokeApiKeyUseCase).to(RevokeApiKeyUseCase).inTransientScope();
  container.bind(TOKENS.RequireApiKeyScopeUseCase).to(RequireApiKeyScopeUseCase).inTransientScope();
  container.bind(TOKENS.AdmitSignInUseCase).to(AdmitSignInUseCase).inTransientScope();
  container
    .bind(TOKENS.ResolveSignedInUserUseCase)
    .to(ResolveSignedInUserUseCase)
    .inTransientScope();
  container.bind(TOKENS.GetMeUseCase).to(GetMeUseCase).inTransientScope();
  container.bind(TOKENS.SaveItemUseCase).to(SaveItemUseCase).inTransientScope();
  container.bind(TOKENS.ListItemsUseCase).to(ListItemsUseCase).inTransientScope();
  container.bind(TOKENS.GetItemUseCase).to(GetItemUseCase).inTransientScope();
  container.bind(TOKENS.SearchItemsUseCase).to(SearchItemsUseCase).inTransientScope();
  container.bind(TOKENS.DeleteItemUseCase).to(DeleteItemUseCase).inTransientScope();
  container.bind(TOKENS.TagItemUseCase).to(TagItemUseCase).inTransientScope();
  container.bind(TOKENS.UntagItemUseCase).to(UntagItemUseCase).inTransientScope();
  container.bind(TOKENS.ListTagsUseCase).to(ListTagsUseCase).inTransientScope();

  container.bind(TOKENS.MeController).to(MeController).inSingletonScope();
  container.bind(TOKENS.ApiKeysController).to(ApiKeysController).inSingletonScope();
  container.bind(TOKENS.ItemsController).to(ItemsController).inSingletonScope();
  container.bind(TOKENS.TagsController).to(TagsController).inSingletonScope();

  return container;
}

/**
 * The embedding model behind the configured endpoint (Cloudflare Workers AI). A failed
 * call isn't tried again: the User is waiting, and the adapter's timeout covers one call.
 */
function embedder({ apiKey, baseUrl }: EmbeddingEnv): IEmbedder {
  const client = new OpenAI({
    apiKey,
    baseURL: baseUrl,
    maxRetries: 0,
    // Set here so OPENAI_LOG can't turn on the client's own logging, which prints the
    // provider's answers, and those can repeat a search.
    logLevel: "off",
  });
  return new OpenAiCompatibleEmbedder(client);
}

/** An S3 client for the Thumbnail bucket, at `endpoint` (the api's own, or the public one for signing). */
function thumbnailS3Client(s3Storage: S3StorageEnv, endpoint: string): S3Client {
  return new S3Client({
    endpoint,
    region: s3Storage.region,
    credentials: {
      accessKeyId: s3Storage.accessKeyId,
      secretAccessKey: s3Storage.secretAccessKey,
    },
    forcePathStyle: s3Storage.forcePathStyle,
    // The SDK's default adds CRC32 checksums to every request, which not every
    // S3-compatible store accepts; only send and check them where S3 requires one.
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
  });
}
