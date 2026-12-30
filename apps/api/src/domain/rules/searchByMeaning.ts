/**
 * How close in meaning an Item must be to a search to be found: the cosine
 * similarity of its closest Embedding, from -1 to 1 (the same meaning).
 *
 * Chosen from made-up searches on the real model: of 17 with one right Item among
 * 12, 0.5 found 10 and 0.425 found 16, letting in about 2 unrelated Items each,
 * mostly after the right one. To be tuned on real Items (issue #335).
 */
export const MIN_SEARCH_SCORE = 0.425;

/**
 * The most Items one search by meaning answers with. More than the Library adds
 * (20), because the API can't tell which of them are already word matches there.
 */
export const MAX_SEARCH_RESULTS = 100;
