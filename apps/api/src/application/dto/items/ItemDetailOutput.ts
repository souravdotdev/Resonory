import type { ItemDetail } from "@resonory/shared/schemas/items";
import type { ItemCardOutput } from "@/application/dto/items/ItemCardOutput";
import type { Item } from "@/domain/entities/Item";

/** One Item in full, as `GET /items/:itemId` answers with it: its card plus its Text. */
export type ItemDetailOutput = ItemDetail;

/** Adds an Item's Text (null when it has none) to its already-built card. */
export function toItemDetailOutput(
  item: Pick<Item, "extractedText">,
  card: ItemCardOutput,
): ItemDetailOutput {
  return { ...card, text: item.extractedText };
}
