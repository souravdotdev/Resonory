import type { Embedding } from "@/domain/entities/Embedding";
import type { ItemRef } from "@/domain/entities/Item";

/** The Embeddings the embedding worker writes. The persistence adapter implements it. */
export interface IEmbeddingRepository {
  /**
   * Makes these the User's Item's only Embeddings, in one transaction: every one
   * it had goes, whichever position or model, so it's never partly embedded and a
   * rerun leaves nothing old behind. Given none, it only clears them. False,
   * storing nothing, when the Item no longer exists (or isn't the User's).
   */
  replaceForItem(ref: ItemRef, embeddings: Embedding[]): Promise<boolean>;
}
