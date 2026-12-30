import { z } from "zod";

/** The longest search by meaning a request may send, once trimmed. */
export const MAX_SEARCH_QUERY_LENGTH = 200;

/**
 * Search the User's Library by meaning (`POST /items/search`). In the body, not the
 * address, so what a User searches for stays out of addresses and access logs.
 */
export const SearchItemsSchema = z.object({
  query: z.string().trim().min(1).max(MAX_SEARCH_QUERY_LENGTH),
});

export type SearchItemsInput = z.infer<typeof SearchItemsSchema>;

/** The Items found, closest in meaning first. Ids only: the Library already holds their cards. */
export const SearchItemsResponseSchema = z.object({
  itemIds: z.array(z.string()),
});

export type SearchItemsResponse = z.infer<typeof SearchItemsResponseSchema>;
