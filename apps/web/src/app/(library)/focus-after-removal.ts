import type { ItemCard } from "@resonory/shared/schemas/items";

/** Marks each card's "More actions" button with its Item's id, so focus can find a card after the list changes. */
export const ITEM_MENU_ATTRIBUTE = "data-item-menu";

/**
 * The Item whose card follows `itemId` in the Library's order (newest first), else the one before it; null
 * when it is the only one. The order is the list's, not the page's: with several columns the card below is
 * not the next Item.
 */
export function neighbourIn(items: ItemCard[], itemId: string): string | null {
  const at = items.findIndex((item) => item.id === itemId);
  if (at === -1) return null;
  return (items[at + 1] ?? items[at - 1])?.id ?? null;
}

/**
 * Where focus goes once a card has left, so a keyboard User keeps their place: the neighbouring card's
 * button, or, when no card is left, the page's heading (the empty Library's or the no-match one).
 */
export function focusAfterRemoval(neighbour: string | null) {
  const next = neighbour
    ? [...document.querySelectorAll<HTMLElement>(`[${ITEM_MENU_ATTRIBUTE}]`)].find(
        (button) => button.getAttribute(ITEM_MENU_ATTRIBUTE) === neighbour,
      )
    : document.querySelector<HTMLElement>("h1");
  next?.focus();
}
