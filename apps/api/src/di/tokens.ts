/**
 * The container's runtime names. Interfaces don't exist at runtime, so each
 * dependency is looked up by a unique Symbol; `di/container.ts` binds them.
 */
export const TOKENS = {
  /** The validated environment (`Env`). */
  Env: Symbol("Env"),
  /** The Drizzle database over the shared Postgres client. */
  Database: Symbol("Database"),
  /** Where Users are stored (`IUserRepository`). */
  UserRepository: Symbol("IUserRepository"),
  /** The Better Auth instance; routes use its web-standard request handler. */
  Auth: Symbol("Auth"),
  /** Finds the User behind a request's Session (`ISessionProvider`). */
  SessionProvider: Symbol("ISessionProvider"),
  /** Makes, lists and deletes a User's API keys (`IApiKeyProvider`). */
  ApiKeyProvider: Symbol("IApiKeyProvider"),
  /** Makes the User's one API key; a conflict when they have one (`CreateApiKeyUseCase`). */
  CreateApiKeyUseCase: Symbol("CreateApiKeyUseCase"),
  /** The User's API key, for the Settings page (`ListApiKeysUseCase`). */
  ListApiKeysUseCase: Symbol("ListApiKeysUseCase"),
  /** Revokes the User's API key by deleting it (`RevokeApiKeyUseCase`). */
  RevokeApiKeyUseCase: Symbol("RevokeApiKeyUseCase"),
  /** Refuses an API key that may not do what a route needs (`RequireApiKeyScopeUseCase`). */
  RequireApiKeyScopeUseCase: Symbol("RequireApiKeyScopeUseCase"),
  /** Serves the `/api-keys` routes (`ApiKeysController`). */
  ApiKeysController: Symbol("ApiKeysController"),
  /** The sign-in rules run before a Session is created (`AdmitSignInUseCase`). */
  AdmitSignInUseCase: Symbol("AdmitSignInUseCase"),
  /** Who is calling; refuses no Session or a deleted User (`ResolveSignedInUserUseCase`). */
  ResolveSignedInUserUseCase: Symbol("ResolveSignedInUserUseCase"),
  /** The signed-in User as the `GET /me` output (`GetMeUseCase`). */
  GetMeUseCase: Symbol("GetMeUseCase"),
  /** Serves `GET /me` (`MeController`). */
  MeController: Symbol("MeController"),
  /** Where Items are stored (`IItemRepository`). */
  ItemRepository: Symbol("IItemRepository"),
  /** The BullMQ Item processing queue the queue provider adds jobs to (`ItemProcessingQueue`). */
  ItemProcessingQueue: Symbol("ItemProcessingQueue"),
  /** Hands background work to the worker (`IQueueProvider`). */
  QueueProvider: Symbol("IQueueProvider"),
  /** The S3 client for the Thumbnail bucket (`S3Client`); bound only when S3 storage is configured. */
  ThumbnailS3Client: Symbol("ThumbnailS3Client"),
  /**
   * The S3 client Thumbnail links are signed with (`S3Client`), at the endpoint browsers
   * reach; the Thumbnail S3 client itself when that's the same. Bound only when S3 storage is configured.
   */
  ThumbnailSigningS3Client: Symbol("ThumbnailSigningS3Client"),
  /** The bucket Thumbnails are kept in, by name (`string`); bound only when S3 storage is configured. */
  ThumbnailBucket: Symbol("ThumbnailBucket"),
  /** Signs links to Thumbnails (`IThumbnailUrlProvider`); bound only when S3 storage is configured. */
  ThumbnailUrlProvider: Symbol("IThumbnailUrlProvider"),
  /** Deletes Thumbnail objects (`IThumbnailStore`); bound only when S3 storage is configured. */
  ThumbnailStore: Symbol("IThumbnailStore"),
  /** Saves a pasted URL as a Processing Item and enqueues its Processing (`SaveItemUseCase`). */
  SaveItemUseCase: Symbol("SaveItemUseCase"),
  /** The User's Library: every Item they've saved, newest first, as Item cards (`ListItemsUseCase`). */
  ListItemsUseCase: Symbol("ListItemsUseCase"),
  /** One of the User's Items in full, its Text included (`GetItemUseCase`). */
  GetItemUseCase: Symbol("GetItemUseCase"),
  /** Permanently deletes one of the User's Items (`DeleteItemUseCase`). */
  DeleteItemUseCase: Symbol("DeleteItemUseCase"),
  /** Where Items' Embeddings are searched (`IEmbeddingRepository`). */
  EmbeddingRepository: Symbol("IEmbeddingRepository"),
  /** Embeds a User's search (`IEmbedder`); bound only when the embedding settings are set. */
  Embedder: Symbol("IEmbedder"),
  /** The User's Items closest in meaning to a search (`SearchItemsUseCase`). */
  SearchItemsUseCase: Symbol("SearchItemsUseCase"),
  /** Serves `POST /items`, `POST /items/search`, `GET /items`, `GET /items/:itemId` and `DELETE /items/:itemId` (`ItemsController`). */
  ItemsController: Symbol("ItemsController"),
  /** Where a User's Tags and the Tags on their Items are stored (`ITagRepository`). */
  TagRepository: Symbol("ITagRepository"),
  /** Puts a Tag on an Item by name, creating the Tag if it's new (`TagItemUseCase`). */
  TagItemUseCase: Symbol("TagItemUseCase"),
  /** Takes a Tag off an Item, keeping the Tag (`UntagItemUseCase`). */
  UntagItemUseCase: Symbol("UntagItemUseCase"),
  /** Serves the Tag routes, such as `POST /items/:itemId/tags` (`TagsController`). */
  TagsController: Symbol("TagsController"),
  /** The User's Tags, most recently used first (`ListTagsUseCase`). */
  ListTagsUseCase: Symbol("ListTagsUseCase"),
  /** Where @fastify/rate-limit counts (`RateLimitRedis`): the fail-fast Redis, or explicitly in memory in tests. */
  RateLimitRedis: Symbol("RateLimitRedis"),
  /** The shared Pino logger (`Logger`), named `"api"`. */
  Logger: Symbol("Logger"),
} as const;
