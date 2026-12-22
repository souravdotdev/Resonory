import { z } from "zod";

/** The path of a request about one Item (`/items/:itemId`). Each request's own params schema builds on it. */
export const ItemParamsSchema = z.object({
  itemId: z.uuid(),
});
