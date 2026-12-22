import type { ItemCard } from "@resonory/shared/schemas/items";

export interface ItemSteps {
  previousId: string | null;
  nextId: string | null;
}

/**
 * The Items either side of `itemId` in the Library's order, null past either end. An Item that isn't in the
 * list (Forward reopened it under a search that hides it) has no place in it, so neither.
 */
export function stepsFrom(items: ItemCard[], itemId: string): ItemSteps {
  const at = items.findIndex(({ id }) => id === itemId);
  if (at === -1) return { previousId: null, nextId: null };
  return { previousId: items[at - 1]?.id ?? null, nextId: items[at + 1]?.id ?? null };
}
