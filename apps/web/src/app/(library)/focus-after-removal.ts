import type { ItemCard } from "@resonory/shared/schemas/items";

/** Marks each card's "More actions" button with its Item's id, so focus can find a card after the list changes. */
export const ITEM_MENU_ATTRIBUTE = "data-item-menu";

/** Marks the link that covers a card and opens its Item's view, with the Item's id. */
export const ITEM_LINK_ATTRIBUTE = "data-item-link";

/**
 * The Item whose card follows `itemId` in the Library's order (newest first), else the one before it; null
 * when no other card is shown. The order is the list's, not the page's: with several columns the card below
 * is not the next Item. `items` is the whole Library and `shown` what the search and Tag filter leave of it,
 * so an Item they hide (deleted from its view) has a neighbour too: the nearest one that is shown.
 */
export function neighbourIn(items: ItemCard[], shown: ItemCard[], itemId: string): string | null {
  const at = items.findIndex((item) => item.id === itemId);
  if (at === -1) return null;
  const shownIds = new Set(shown.map((item) => item.id));
  const isShown = (item: ItemCard) => shownIds.has(item.id);
  const before = items.slice(0, at).reverse();
  return (items.slice(at + 1).find(isShown) ?? before.find(isShown))?.id ?? null;
}

function markedWith(attribute: string, itemId: string): HTMLElement | undefined {
  return [...document.querySelectorAll<HTMLElement>(`[${attribute}]`)].find(
    (element) => element.getAttribute(attribute) === itemId,
  );
}

/** The "More actions" button of an Item's card, when its card is on the page. */
export function menuButtonOf(itemId: string): HTMLElement | undefined {
  return markedWith(ITEM_MENU_ATTRIBUTE, itemId);
}

/** The link that opens an Item's view from its card, when its card is on the page. */
export function cardLinkOf(itemId: string): HTMLElement | undefined {
  return markedWith(ITEM_LINK_ATTRIBUTE, itemId);
}

/**
 * Where focus goes once a card has left, so a keyboard User keeps their place: the neighbouring card's
 * button, or, when no card is left, the page's heading (the empty Library's or the no-match one).
 */
export function focusAfterRemoval(neighbour: string | null) {
  const next = neighbour ? menuButtonOf(neighbour) : document.querySelector<HTMLElement>("h1");
  next?.focus();
}
