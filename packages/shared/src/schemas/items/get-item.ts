import { z } from "zod";
import { ItemCardSchema } from "./item-card";

/** The Item a request reads (`GET /items/:itemId`). */
export const GetItemParamsSchema = z.object({
  itemId: z.uuid(),
});

export type GetItemParams = z.infer<typeof GetItemParamsSchema>;

/** One Item in full: its card plus its Text, which no card or list carries. */
export const ItemDetailSchema = ItemCardSchema.extend({
  // Null when the Item has no Text.
  text: z.string().nullable(),
});

export type ItemDetail = z.infer<typeof ItemDetailSchema>;
