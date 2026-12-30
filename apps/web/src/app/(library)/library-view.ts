import { useState } from "react";
import type { ItemCard } from "@resonory/shared/schemas/items";
import { itemsAddedByMeaning, itemsMatching, queryWords } from "./library-search";
import {
  ALL_ITEMS,
  filterLabel,
  itemsFilteredBy,
  railModel,
  type RailModel,
  type TagFilter,
} from "./library-tags";
import { useSearchByMeaning } from "./use-search-by-meaning";

/** What the User has narrowed the Library to, and what that leaves. */
export interface LibraryView {
  /** What is typed in the search, as typed. */
  query: string;
  setQuery: (query: string) => void;
  filter: TagFilter;
  setFilter: (filter: TagFilter) => void;
  /** Whether the query has any words. */
  searching: boolean;
  /**
   * The Items the search leaves (what the rail counts from) narrowed by the filter: what the grid shows. Word
   * matches first, then the Items found by meaning.
   */
  shown: ItemCard[];
  /**
   * The whole Library in the order `shown` is in, so an Item the search or filter hides has a place among
   * those it shows: Library order, but for the Items found by meaning, which are at the end.
   */
  ordered: ItemCard[];
  /** Whether search by meaning may still add Items to `shown`. */
  pending: boolean;
  /** The filter's name for the heading and the no-match sentence; null for none. */
  filterName: string | null;
  rail: RailModel;
  /**
   * Changes whenever the search or the filter does, so the grid can start over. Not when Items found by
   * meaning arrive: they join the grid already there.
   */
  gridKey: string;
  clearSearch: () => void;
  showAll: () => void;
  /** Drops the search and the filter. */
  clearAll: () => void;
}

/**
 * The search and the Tag filter over the User's Items. Held in the page only, not in the address or in
 * storage. Word search and the filter run here; search by meaning asks the server and adds what it finds below
 * the word matches (root ADR 0008). The filter narrows what both leave, so the rail's counts follow the search.
 */
export function useLibraryView(items: ItemCard[]): LibraryView {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<TagFilter>(ALL_ITEMS);

  const wordMatches = itemsMatching(items, query);
  const byMeaning = useSearchByMeaning(query);
  const added = itemsAddedByMeaning(items, wordMatches, byMeaning.itemIds);
  const matching = added.length === 0 ? wordMatches : [...wordMatches, ...added];
  const ordered =
    added.length === 0 ? items : [...items.filter((item) => !added.includes(item)), ...added];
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
    ordered,
    pending: byMeaning.pending,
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
