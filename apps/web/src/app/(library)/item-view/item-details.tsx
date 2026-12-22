import type { ItemCard } from "@resonory/shared/schemas/items";

/** What the Item's card already holds, in full: nothing is clamped or left out here. */
export function ItemDetails({ item, titleId }: { item: ItemCard; titleId: string }) {
  return (
    <h2 id={titleId} className="text-xl/[26px] font-[525] wrap-anywhere text-text-heading">
      {item.title || item.sourceUrl}
    </h2>
  );
}
