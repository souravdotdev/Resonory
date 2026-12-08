import type { ItemCard } from "@resonory/shared/schemas/items";

/** What the Library is narrowed to by Tag: everything, the Items with no Tags, or one Tag (by Tag name). One at a time. */
export type TagFilter = { kind: "all" } | { kind: "untagged" } | { kind: "tag"; name: string };

/** The filter that narrows nothing. */
export const ALL_ITEMS: TagFilter = { kind: "all" };

/** A Tag in the rail: its Tag name and how many of the Items it is counted over carry it. */
export interface TagCount {
  name: string;
  count: number;
}

/** Whether two filters are the same one. */
export function sameFilter(a: TagFilter, b: TagFilter): boolean {
  return a.kind === b.kind && (a.kind !== "tag" || (b.kind === "tag" && a.name === b.name));
}

/** What the heading and the no-match sentence call a filter; null for none. */
export function filterLabel(filter: TagFilter): string | null {
  if (filter.kind === "all") return null;
  return filter.kind === "untagged" ? "Untagged" : filter.name;
}

/** The Items a filter leaves, in their order. */
export function itemsFilteredBy(items: ItemCard[], filter: TagFilter): ItemCard[] {
  if (filter.kind === "all") return items;
  if (filter.kind === "untagged") return items.filter((item) => item.tags.length === 0);
  return items.filter((item) => item.tags.some((tag) => tag.name === filter.name));
}

/** What the Tag rail and the Tags panel list: the counts of the Items the search leaves, and the current filter. */
export interface RailModel {
  total: number;
  untagged: number;
  tags: TagCount[];
  filter: TagFilter;
}

/** The rail's content for the Items a search leaves, with the selected Tag kept in the list. */
export function railModel(matching: ItemCard[], filter: TagFilter): RailModel {
  return {
    total: matching.length,
    untagged: itemsFilteredBy(matching, { kind: "untagged" }).length,
    tags: tagCounts(matching, filter.kind === "tag" ? filter.name : undefined),
    filter,
  };
}

/**
 * The Tags the given Items carry, with how many Items carry each, most used first and then by name. The
 * selected Tag is kept (with a count of 0 if none carries it) so the rail never loses the User's place.
 */
export function tagCounts(items: ItemCard[], selected?: string): TagCount[] {
  const counts = new Map<string, number>();
  for (const item of items) {
    for (const tag of item.tags) counts.set(tag.name, (counts.get(tag.name) ?? 0) + 1);
  }
  if (selected !== undefined && !counts.has(selected)) counts.set(selected, 0);
  return [...counts]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
}

/** Typed text as a Tag name is written: trimmed, lowercase, spaces to hyphens (as the Tags doc says the client matches). */
export function asTagName(text: string): string {
  return text.trim().toLowerCase().replace(/\s+/g, "-");
}

/** The Tags whose names contain what the User typed in "Find a Tag". Nothing typed keeps them all. */
export function findTags(tags: TagCount[], text: string): TagCount[] {
  const wanted = asTagName(text);
  return wanted === "" ? tags : tags.filter((tag) => tag.name.includes(wanted));
}
