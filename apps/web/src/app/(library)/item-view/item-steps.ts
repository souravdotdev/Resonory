import type { ItemCard } from "@resonory/shared/schemas/items";
import { isTypingTarget } from "@/lib/is-typing-target";
import { moveToItem } from "./open-item";

export interface ItemSteps {
  previousId: string | null;
  nextId: string | null;
}

/**
 * The nearest shown Items either side of `itemId` in the order of `items`, null when none is shown on that
 * side. `items` is the whole Library, in the order the grid shows it, and `shown` what the search and Tag filter leave of it, so an Item they
 * hide (Forward reopened it, say) keeps its place.
 */
export function stepsFrom(items: ItemCard[], shown: ItemCard[], itemId: string): ItemSteps {
  const at = items.findIndex(({ id }) => id === itemId);
  if (at === -1) return { previousId: null, nextId: null };
  const shownIds = new Set(shown.map(({ id }) => id));
  const isShown = ({ id }: ItemCard) => shownIds.has(id);
  const before = items.slice(0, at).reverse();
  return {
    previousId: before.find(isShown)?.id ?? null,
    nextId: items.slice(at + 1).find(isShown)?.id ?? null,
  };
}

/** Marks the frame a player is in once Play is pressed: while focus is in it, the arrow keys are the player's. */
export const ITEM_PLAYER_ATTRIBUTE = "data-item-player";

/**
 * Left and Right move to the previous and next Item. Not while a player has focus, a text field (they move
 * its cursor), or anything drawn outside the view (a menu of the player's); focus that has fallen to the page belongs to the view. Not with a
 * modifier either: Alt+Left is the browser's Back. A key held down moves once, as browsers refuse a page that
 * rewrites its address too often.
 */
export function stepOnArrowKey(
  event: KeyboardEvent,
  view: HTMLElement | null,
  { previousId, nextId }: ItemSteps,
) {
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
  if (event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const target = event.target;
  if (!(target instanceof Element) || target.closest(`[${ITEM_PLAYER_ATTRIBUTE}]`)) return;
  if (isTypingTarget(target)) return;
  if (target !== document.body && !view?.contains(target)) return;

  const itemId = event.key === "ArrowLeft" ? previousId : nextId;
  if (itemId === null) return;
  event.preventDefault();
  moveToItem(itemId);
}
