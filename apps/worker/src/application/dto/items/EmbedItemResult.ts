/**
 * Embedded, with how many Embeddings the Item now has; empty: it has no words
 * to embed; missing: the Item was deleted (or isn't the User's), before or while
 * it was being embedded; or unconfigured: no provider is set up, so nothing was
 * asked.
 */
export type EmbedItemResult =
  | { outcome: "embedded"; embeddings: number }
  | { outcome: "empty" }
  | { outcome: "missing" }
  | { outcome: "unconfigured" };
