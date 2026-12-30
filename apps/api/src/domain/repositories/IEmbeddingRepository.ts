/** What to look for: whose Items, how close to which vector, and how many at most. */
export interface ClosestItemsQuery {
  userId: string;
  /** The search's own Embedding, from the model Items' Embeddings come from. */
  vector: number[];
  /** The lowest score to include, as cosine similarity. */
  minScore: number;
  limit: number;
}

/** Reads the Embeddings the worker stores. The persistence adapter implements it. */
export interface IEmbeddingRepository {
  /**
   * The ids of the User's Items closest in meaning to `vector`, closest first,
   * then by id. An Item's score is that of its closest Embedding, so each comes
   * once however many it has. Embeddings from another model are ignored: their
   * vectors can't be compared.
   */
  findClosestItemIds(query: ClosestItemsQuery): Promise<string[]>;
}
