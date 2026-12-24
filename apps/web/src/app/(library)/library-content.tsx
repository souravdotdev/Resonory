"use client";

import { useCallback } from "react";
import { flushSync } from "react-dom";
import type { ItemCard, ItemTagsResponse } from "@resonory/shared/schemas/items";
import { isDialogOpen } from "@/components/use-modal-dialog";
import { focusAfterRemoval, neighbourIn } from "./focus-after-removal";
import { HeaderRowContent } from "./header-row";
import { ItemView } from "./item-view/item-view";
import { useTagChanges } from "./item-view/use-tag-changes";
import { LibraryGrid } from "./library-grid";
import { TagRail, TagsButton, TagsPanel, useTagsPanel } from "./library-rail";
import { LibraryHeading, NoMatches } from "./library-results";
import { LibrarySearchField } from "./library-search-field";
import type { TagFilter } from "./library-tags";
import { useLibraryView } from "./library-view";

/**
 * A Library that has Items: the search in the header, the Tag rail, the heading row and the masonry (or
 * "Nothing here." when the search and filter leave none). The heading row stays either way, so the count
 * is announced when it falls to 0 and the narrow screens' Tags button stays reachable. The Item view opens
 * over it for `openItem` and moves through the Items the search and filter show; an Item deleted there leaves
 * the same way as one deleted from its card.
 */
export function LibraryContent({
  items,
  openItem,
  onLoaded,
  onTagsChanged,
  onDeleted,
}: {
  items: ItemCard[];
  /** The Item whose view is open over the Library, whether or not the search and filter show its card. */
  openItem: ItemCard | null;
  /**
   * The open Item was loaded again, and may have changed since the Library was. `tagsAreCurrent` is false when
   * its Tags were changed while it loaded: the ones the Library has are newer. Keep it the same function.
   */
  onLoaded: (card: ItemCard, tagsAreCurrent: boolean) => void;
  /** An Item's Tags have changed to these. Keep it the same function. */
  onTagsChanged: (itemId: string, tags: ItemTagsResponse) => void;
  onDeleted: (itemId: string) => void;
}) {
  const view = useLibraryView(items);
  const tagChanges = useTagChanges(onTagsChanged);
  const { watchLoad } = tagChanges;
  const handleLoad = useCallback(
    (itemId: string) => {
      const tagsAreCurrent = watchLoad(itemId);
      return (card: ItemCard) => onLoaded(card, tagsAreCurrent());
    },
    [watchLoad, onLoaded],
  );
  const [panelOpen, setPanelOpen] = useTagsPanel();
  const query = view.query.trim();

  const pickAndClosePanel = (filter: TagFilter) => {
    view.setFilter(filter);
    setPanelOpen(false);
  };

  // The card goes at once (not batched), so focus can move to what is left before the User tabs anywhere. The
  // neighbour is picked from the list, in Library order, not from the page, where the columns interleave. A
  // view opened while the delete was still running keeps the focus it has.
  function handleDeleted(itemId: string) {
    const neighbour = neighbourIn(items, view.shown, itemId);
    flushSync(() => onDeleted(itemId));
    if (!isDialogOpen()) focusAfterRemoval(neighbour);
  }

  return (
    <>
      <HeaderRowContent>
        <LibrarySearchField query={view.query} onChange={view.setQuery} />
      </HeaderRowContent>
      <div className="mx-auto flex w-full max-w-[1440px] gap-6 px-4 sm:px-6">
        <TagRail {...view.rail} onPick={view.setFilter} />
        <div className="min-w-0 flex-1 py-8">
          <LibraryHeading
            query={view.searching ? query : ""}
            filter={view.filterName}
            count={view.shown.length}
            trailing={<TagsButton open={panelOpen} onToggle={() => setPanelOpen(!panelOpen)} />}
            onClear={view.clearAll}
          />
          {panelOpen && <TagsPanel {...view.rail} onPick={pickAndClosePanel} />}
          {view.shown.length === 0 ? (
            <NoMatches
              query={query}
              filter={view.filterName}
              onClear={view.searching ? view.clearSearch : view.showAll}
            />
          ) : (
            // Keyed by the search and the filter, so the cards rise in again when either changes.
            <LibraryGrid key={view.gridKey} items={view.shown} onDeleted={handleDeleted} />
          )}
        </div>
      </div>
      {openItem && (
        <ItemView
          item={openItem}
          items={items}
          shown={view.shown}
          tagChanges={tagChanges}
          onLoad={handleLoad}
          onDeleted={handleDeleted}
        />
      )}
    </>
  );
}
