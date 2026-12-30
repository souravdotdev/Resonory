/**
 * How close in meaning an Item must be to a search to be found: the cosine
 * similarity of its closest Embedding, from -1 to 1 (the same meaning). To be
 * tuned on real Items before release.
 */
export const MIN_SEARCH_SCORE = 0.5;

/** The most Items one search by meaning finds. */
export const MAX_SEARCH_RESULTS = 20;
