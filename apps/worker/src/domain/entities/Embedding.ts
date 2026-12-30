/** The position of the Embedding of an Item's title and description, its first. */
export const TITLE_AND_DESCRIPTION_POSITION = 0;

/** Words of an Item to embed, and the position its Embedding takes. */
export interface EmbeddingInput {
  position: number;
  text: string;
}

/** What some of an Item's words mean, as a vector, at its position among the Item's Embeddings. */
export interface Embedding {
  position: number;
  vector: number[];
}
