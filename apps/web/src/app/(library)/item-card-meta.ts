import type { ItemCard } from "@resonory/shared/schemas/items";

/** "saved in March", with the year once it isn't this year. */
export function savedIn(createdAt: string, now: Date = new Date()): string {
  const date = new Date(createdAt);
  const month = date.toLocaleString("en-US", { month: "long" });
  return date.getFullYear() === now.getFullYear()
    ? `saved in ${month}`
    : `saved in ${month} ${date.getFullYear()}`;
}

/**
 * The card's meta line (DESIGN.md "Item card"): "Processing" (pulsing) while the Item is Processing, the
 * failure message of a Failed one, otherwise when it was saved. The layout reads it too, since a long
 * failure message wraps.
 */
export function cardMeta(item: ItemCard): { text: string; processing: boolean } {
  switch (item.status) {
    case "processing":
      return { text: "Processing", processing: true };
    case "failed":
      return { text: item.failureMessage ?? "Couldn't save this page", processing: false };
    default:
      return { text: savedIn(item.createdAt), processing: false };
  }
}
