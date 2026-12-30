/**
 * The worker container's runtime names, separate from the API's `TOKENS`.
 * Interfaces don't exist at runtime, so each dependency is looked up by a
 * unique Symbol; each process's container (`di/processingContainer.ts`, `di/taggingContainer.ts`,
 * `di/embeddingContainer.ts`, `di/backfillContainer.ts`) binds the ones it uses.
 */
export const WORKER_TOKENS = {
  /** The shared Pino logger (`@resonory/logger`), named after the process (`"item-processing-worker"`, `"item-tagging-worker"`, `"item-embedding-worker"` or `"embedding-backfill"`). */
  Logger: Symbol("Logger"),
  /** The Drizzle database over the shared Postgres client. */
  Database: Symbol("Database"),
  /** The shared Redis connection (`maxRetriesPerRequest: null`, as BullMQ needs) jobs arrive on; in the backfill, one that gives up when Redis is down. */
  RedisConnection: Symbol("RedisConnection"),
  /** `IItemRepository`: the Items Processing reads and finishes. */
  ItemRepository: Symbol("IItemRepository"),
  /** `IUrlFetcher`: the guarded fetch of every Source URL. */
  UrlFetcher: Symbol("IUrlFetcher"),
  /** `IJsonFetcher`: the guarded fetch of a small JSON answer (an oEmbed endpoint's), the same fetcher as `UrlFetcher`. */
  JsonFetcher: Symbol("IJsonFetcher"),
  /** `IOEmbedProvider`: the guarded oEmbed lookup that types and titles a page. */
  OEmbedProvider: Symbol("IOEmbedProvider"),
  /** `IImageFetcher`: the guarded download of an image a Thumbnail is made from, the same fetcher as `UrlFetcher`. */
  ImageFetcher: Symbol("IImageFetcher"),
  /** `IThumbnailResizer`: turns a downloaded image into a card Thumbnail (sharp). */
  ThumbnailResizer: Symbol("IThumbnailResizer"),
  /** `IThumbnailStore`: where Thumbnails are kept, the S3 bucket (unbound without the `S3_*` settings). */
  ThumbnailStore: Symbol("IThumbnailStore"),
  /** The AWS SDK S3 client on the Thumbnail bucket's endpoint (unbound without the `S3_*` settings). */
  ThumbnailS3Client: Symbol("ThumbnailS3Client"),
  /** The name of the S3 bucket Thumbnails are kept in, `S3_BUCKET` (unbound without the `S3_*` settings). */
  ThumbnailBucket: Symbol("ThumbnailBucket"),
  /** `IPageHeadParser`: turns already-captured page content into a head, skipping the fetch. */
  PageHeadParser: Symbol("IPageHeadParser"),
  /** `ITextExtractor`: turns already-captured page content into its main-content text. */
  TextExtractor: Symbol("ITextExtractor"),
  /** The BullMQ Item tagging queue the processing worker produces onto and closes on shutdown, as `ItemTaggingQueue`. */
  ItemTaggingQueue: Symbol("ItemTaggingQueue"),
  /** The BullMQ Item embedding queue the processing worker and the backfill produce onto and close when they end, as `ItemEmbeddingQueue`. */
  ItemEmbeddingQueue: Symbol("ItemEmbeddingQueue"),
  /** The BullMQ Item processing queue the processing worker registers its sweep job on and closes on shutdown. */
  ItemProcessingQueue: Symbol("ItemProcessingQueue"),
  /** `IQueueProvider`: queues the worker's follow-up jobs (AI tagging, embedding) on their own queues. */
  QueueProvider: Symbol("IQueueProvider"),
  /** `ITagRepository`: the Tags AI tagging reads and puts on Items. */
  TagRepository: Symbol("ITagRepository"),
  /** `ITagSuggester`: the language model AI tagging asks (unbound without `AI_TAGGING_API_KEY`). */
  TagSuggester: Symbol("ITagSuggester"),
  /** `IEmbeddingRepository`: the Embeddings kept for each Item. */
  EmbeddingRepository: Symbol("IEmbeddingRepository"),
  /** `IEmbedder`: the model that embeds an Item's words (unbound without the `EMBEDDING_*` settings). */
  Embedder: Symbol("IEmbedder"),
  /** `ProcessItemUseCase`: what a Process Item job runs. */
  ProcessItemUseCase: Symbol("ProcessItemUseCase"),
  /** `FailItemUseCase`: what a Process Item job's last failed attempt runs. */
  FailItemUseCase: Symbol("FailItemUseCase"),
  /** `SweepStuckItemsUseCase`: what the processing worker's repeating sweep job runs. */
  SweepStuckItemsUseCase: Symbol("SweepStuckItemsUseCase"),
  /** `TagItemUseCase`: what a Tag Item job runs. */
  TagItemUseCase: Symbol("TagItemUseCase"),
  /** `EmbedItemUseCase`: what an Embed Item job runs. */
  EmbedItemUseCase: Symbol("EmbedItemUseCase"),
  /** `BackfillEmbeddingsUseCase`: what the backfill command runs. */
  BackfillEmbeddingsUseCase: Symbol("BackfillEmbeddingsUseCase"),
} as const;
