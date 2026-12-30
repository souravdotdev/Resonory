import type { Embedding } from "@/domain/entities/Embedding";
import type { ItemRef } from "@/domain/entities/Item";

/** Which batch of Items to read: at most `limit`, following the Item `after` (from the first without one). */
export interface BatchOfItems {
  after: string | undefined;
  limit: number;
}

/** The Embeddings the embedding worker writes. The persistence adapter implements it. */
export interface IEmbeddingRepository {
  /**
   * Makes these the User's Item's only Embeddings, in one transaction: every one
   * it had goes, whichever position or model, so it's never partly embedded and a
   * rerun leaves nothing old behind. Given none, it only clears them. False,
   * storing nothing, when the Item no longer exists (or isn't the User's).
   */
  replaceForItem(ref: ItemRef, embeddings: Embedding[]): Promise<boolean>;
  /**
   * A batch of every User's Ready Items that have something to embed (what
   * `embeddingInputs` would make a text of) but no Embedding from the current
   * model. In Item id order, so passing the last id as `after` gives the next
   * batch; none are left once a batch is empty.
   */
  findUnembedded(batch: BatchOfItems): Promise<ItemRef[]>;
}
