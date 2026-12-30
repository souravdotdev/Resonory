// The same Item types and statuses as the API's Items domain and the database
// enums; tests/unit/domain/schema-agreement.test.ts keeps them in step.
export const ITEM_TYPES = [
  "article",
  "post",
  "video",
  "image",
  "audio",
  "pdf",
  "code",
  "file",
  "link",
] as const;
export type ItemType = (typeof ITEM_TYPES)[number];

export const ITEM_STATUSES = ["processing", "ready", "failed"] as const;
export type ItemStatus = (typeof ITEM_STATUSES)[number];

/** Which Item, and whose: every Item the worker reads or changes is scoped to its User. */
export interface ItemRef {
  itemId: string;
  userId: string;
  /**
   * Already-rendered page content (issue #143/#145), captured by the
   * browser extension and carried on the job unchanged. When present,
   * `ProcessItemUseCase` builds its page representation from it directly
   * and never calls the network fetcher for this job.
   */
  html?: string;
  /**
   * A video's plain caption text (issue #164), read by the extension from
   * the YouTube tab and carried on the job unchanged. When present alongside
   * `html`, it is the Item's Text ahead of anything extracted from `html`;
   * without `html` it is ignored (Text comes only from captured content).
   */
  captions?: string;
}

/** What Processing needs to know about an Item. */
export interface Item {
  id: string;
  userId: string;
  sourceUrl: string;
  // Null only while the Item is Processing.
  type: ItemType | null;
  status: ItemStatus;
}

/** How much of an Item's Text the model sees: its start, never the whole (Items ADR 0004). */
export const TAGGING_TEXT_LENGTH = 4000;

/**
 * How many of the User's Tag names the model is told, most recently used first,
 * so a call stays small for a User with many Tags (Items ADR 0004). The model can
 * still be answered with a Tag it wasn't told about; that reuses the Tag.
 */
export const TAGGING_TAG_NAMES_LIMIT = 200;

/**
 * The excerpt of an Item AI tagging sends to the model (Items ADR 0004): its
 * title, description, Source URL and Item type, and only the start of its Text
 * (`TAGGING_TEXT_LENGTH` characters), never the whole. Without Text, `text` is null.
 */
export interface TaggableItem {
  title: string | null;
  description: string | null;
  sourceUrl: string;
  type: ItemType | null;
  text: string | null;
}

/** How much of an Item's Text is embedded: its start, as far as keyword indexing reads (Items ADR 0009). */
export const EMBEDDING_TEXT_LENGTH = 100_000;

/**
 * The words of an Item that are embedded, and so sent to the provider (Items
 * ADR 0009): its title, its description and the start of its Text
 * (`EMBEDDING_TEXT_LENGTH` characters). Never its Source URL or Tags. Without
 * Text, `text` is null.
 */
export interface EmbeddableItem {
  title: string | null;
  description: string | null;
  text: string | null;
}

/** What the page says it is called and is about; written to the Item when it becomes Ready. */
export interface ItemMetadata {
  title: string | null;
  description: string | null;
}

/** No title and no description: the page couldn't be read, or said nothing. */
export const NO_METADATA: ItemMetadata = { title: null, description: null };

/**
 * What Processing decided for an Item from its own save: its Item type, its
 * title and description, and its Thumbnail key (null without a Thumbnail).
 */
export interface ItemPreview {
  type: ItemType;
  metadata: ItemMetadata;
  thumbnailKey: string | null;
}

/**
 * What Processing learned about an Item, written to it in one update when it
 * becomes Ready: its preview plus its own Text (null without one).
 */
export interface ReadyItem extends ItemPreview {
  text: string | null;
}
