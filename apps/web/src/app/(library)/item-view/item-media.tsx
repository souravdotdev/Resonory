import type { ItemCard } from "@resonory/shared/schemas/items";

/** The Item view's media area: the whole Thumbnail in a 16:9 frame, edge to edge; nothing at all without one. */
export function ItemMedia({ item }: { item: ItemCard }) {
  if (!item.thumbnailUrl) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- signed, short-lived private link (ADR 0008)
    <img
      src={item.thumbnailUrl}
      alt=""
      className="block aspect-video w-full bg-canvas object-contain"
    />
  );
}
