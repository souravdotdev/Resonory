import type { ItemCard } from "@resonory/shared/schemas/items";

/** The words of a query: split on whitespace, lowercased. An empty or all-space query has none. */
export function queryWords(query: string): string[] {
  return query.toLowerCase().split(/\s+/).filter(Boolean);
}

/**
 * What a search looks in for one Item, lowercased: its title, description, Source URL and Tags. Each Tag
 * is there twice, as its Tag name and as the words in it (hyphens read as spaces), so "machine learning"
 * finds `machine-learning`.
 */
function searchableText(item: ItemCard): string {
  const tags = item.tags.flatMap((tag) => [tag.name, tag.name.replaceAll("-", " ")]);
  return [item.title, item.description, item.sourceUrl, ...tags]
    .filter(Boolean)
    .join("\n")
    .toLowerCase();
}

/** Whether every word of the query appears in the Item (case-insensitive substring). An empty query matches everything. */
export function matchesQuery(item: ItemCard, query: string): boolean {
  const words = queryWords(query);
  if (words.length === 0) return true;
  const text = searchableText(item);
  return words.every((word) => text.includes(word));
}

/** The Items a query matches, in their order. The one list the Library shows and (later) the Tag rail counts from. */
export function itemsMatching(items: ItemCard[], query: string): ItemCard[] {
  return queryWords(query).length === 0 ? items : items.filter((item) => matchesQuery(item, query));
}
