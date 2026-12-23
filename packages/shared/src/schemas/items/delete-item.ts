import type { z } from "zod";
import { ItemParamsSchema } from "./item-params";

/** The Item a request deletes (`DELETE /items/:itemId`). */
export const DeleteItemParamsSchema = ItemParamsSchema;

export type DeleteItemParams = z.infer<typeof DeleteItemParamsSchema>;
