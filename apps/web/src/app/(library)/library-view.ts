import { useState } from "react";
import type { ItemCard } from "@resonory/shared/schemas/items";
import { itemsMatching, queryWords } from "./library-search";
import {
  ALL_ITEMS,
  filterLabel,
  itemsFilteredBy,
  railModel,
  type RailModel,
  type TagFilter,
} from "./library-tags";

/** What the User has narrowed the Library to, and what that leaves. */
export interface LibraryView {
  /** What is typed in the search, as typed. */
  query: string;
  setQuery: (query: string) => void;
  filter: TagFilter;
  setFilter: (filter: TagFilter) => void;
  /** Whether the query has any words. */
  searching: boolean;
  /** The Items the search leaves (what the rail counts from) narrowed by the filter: what the grid shows. */
  shown: ItemCard[];
  /** The filter's name for the heading and the no-match sentence; null for none. */
  filterName: string | null;
  rail: RailModel;
  /** Changes whenever the search or the filter does, so the grid can start over. */
  gridKey: string;
  clearSearch: () => void;
  showAll: () => void;
  /** Drops the search and the filter. */
  clearAll: () => void;
}

/**
 * The search and the Tag filter over the User's Items. Held in the page only, not in the address or in
 * storage. The filter narrows what the search leaves, so the rail's counts follow the search.
 */
export function useLibraryView(items: ItemCard[]): LibraryView {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<TagFilter>(ALL_ITEMS);

  const matching = itemsMatching(items, query);
  const words = queryWords(query);
  const selectedTag = filter.kind === "tag" ? filter.name : "";
  const clearSearch = () => setQuery("");
  const showAll = () => setFilter(ALL_ITEMS);

  return {
    query,
    setQuery,
    filter,
    setFilter,
    searching: words.length > 0,
    shown: itemsFilteredBy(matching, filter),
    filterName: filterLabel(filter),
    rail: railModel(matching, filter),
    gridKey: `${words.join(" ")}|${filter.kind}|${selectedTag}`,
    clearSearch,
    showAll,
    clearAll: () => {
      clearSearch();
      showAll();
    },
  };
}
