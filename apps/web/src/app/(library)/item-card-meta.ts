import type { ItemCard } from "@resonory/shared/schemas/items";

/** The source's domain, without a leading `www.`; the whole address if it can't be read. */
export function sourceDomain(sourceUrl: string): string {
  try {
    return new URL(sourceUrl).hostname.replace(/^www\./, "");
  } catch {
    return sourceUrl;
  }
}

/** The exact day an Item was saved, in the User's time zone: "December 5 2026". */
export function savedOn(createdAt: string): string {
  const date = new Date(createdAt);
  const month = date.toLocaleString("en-US", { month: "long" });
  return `${month} ${date.getDate()} ${date.getFullYear()}`;
}

/**
 * The card's meta line (DESIGN.md "Item card"): "Processing" (pulsing) while the Item is Processing, the
 * failure message of a Failed one, otherwise the day it was saved. The layout reads it too, since a long
 * failure message wraps.
 */
export function cardMeta(item: ItemCard): { text: string; processing: boolean } {
  switch (item.status) {
    case "processing":
      return { text: "Processing", processing: true };
    case "failed":
      return { text: item.failureMessage ?? "Couldn't save this page", processing: false };
    default:
      return { text: savedOn(item.createdAt), processing: false };
  }
}
