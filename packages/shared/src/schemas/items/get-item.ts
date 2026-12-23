import { z } from "zod";
import { ItemCardSchema } from "./item-card";
import { ItemParamsSchema } from "./item-params";

/** The Item a request reads (`GET /items/:itemId`). */
export const GetItemParamsSchema = ItemParamsSchema;

export type GetItemParams = z.infer<typeof GetItemParamsSchema>;

/** One Item in full: its card plus its Text, which no card or list carries. */
export const ItemDetailSchema = ItemCardSchema.extend({
  // Null when the Item has no Text.
  text: z.string().nullable(),
});

export type ItemDetail = z.infer<typeof ItemDetailSchema>;
