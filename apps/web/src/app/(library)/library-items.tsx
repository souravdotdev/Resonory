"use client";

import { useCallback, useEffect, useState } from "react";
import type { ItemCard } from "@resonory/shared/schemas/items";
import { ApiError, fetchItems } from "@/lib/api";
import { tryFailure } from "@/lib/notify";
import { EmptyLibrary } from "./empty-library";
import { hadItems, rememberHadItems } from "./had-items";
import { HeaderRowContent } from "./header-row";
import { LibraryGrid } from "./library-grid";
import { TagRail, TagsButton, TagsPanel } from "./library-rail";
import { LibraryHeading, NoMatches } from "./library-results";
import { itemsMatching, queryWords } from "./library-search";
import { LibrarySearchField } from "./library-search-field";
import { ALL, filterLabel, itemsFilteredBy, tagCounts, type TagFilter } from "./library-tags";
import { useSession } from "./session-gate";

/** How often an empty Library looks again for its first Item, besides when the window regains focus. */
const POLL_MS = 10_000;

/** The first load's error toast. Each try has its own, so a retry that fails at once still shows (see `tryFailure`). */
const loadFailure = tryFailure("library-load-failed");

type View =
  | { kind: "loading" }
  | { kind: "failed" }
  | { kind: "empty"; quiet: boolean }
  | { kind: "items"; items: ItemCard[] };

/**
 * The User's newest Items, fetched in the browser (the Session cookie lives there, ADR 0003). If the API
 * says the Session has ended mid-use, the gate sends the User to sign-in; any other failure of the first load
 * is an error toast with a "Try again" action that loads it again. With no Items it shows the empty Library: the first run for a new User, the quieter version for one who
 * had Items on this device (`had-items.ts`). While empty it looks again when the window regains focus and
 * every ten seconds, so the first Item replaces the empty state without a reload. With Items it shows
 * them as a masonry of cards (`LibraryGrid`).
 */
export function LibraryItems() {
  const { endSession, user } = useSession();
  const [view, setView] = useState<View>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);
  // What the User has typed in the search. Held here only: not in the address or in storage.
  const [query, setQuery] = useState("");
  // Which Tag (or Untagged, or none) the Library is narrowed to. Held here only, like the search.
  const [filter, setFilter] = useState<TagFilter>(ALL);
  // Whether the narrow screens' Tags panel is open.
  const [panelOpen, setPanelOpen] = useState(false);

  // "Try again" on the failure toast: this try's toast goes, and the first load runs again from the start.
  const retry = useCallback(() => {
    loadFailure.begin();
    setView({ kind: "loading" });
    setAttempt((n) => n + 1);
  }, []);

  const load = useCallback(
    (isStale: () => boolean) => {
      fetchItems().then(
        (list) => {
          if (isStale()) return;
          if (list.items.length > 0) {
            rememberHadItems(user.id);
            setView({ kind: "items", items: list.items });
          } else {
            setView({ kind: "empty", quiet: hadItems(user.id) });
          }
        },
        (error: unknown) => {
          if (isStale()) return;
          if (error instanceof ApiError && error.code === "unauthorized") endSession();
          // A later look failing leaves what is already shown; only the first load is an error.
          else setView((current) => (current.kind === "loading" ? { kind: "failed" } : current));
        },
      );
    },
    [endSession, user.id],
  );

  useEffect(() => {
    let stale = false;
    load(() => stale);
    return () => {
      stale = true;
    };
  }, [load, attempt]);

  // The first load failing is an error toast over an empty page, with the way to try again. It goes when
  // a try works (the Library shows) or the page does. Nothing clears it while a retry is in flight: that
  // try's toast has an id of its own, which a quick failure raises straight away (see `tryFailure`).
  const failed = view.kind === "failed";
  useEffect(() => {
    if (failed) {
      loadFailure.fail(
        "We couldn't load your Library just now. Check your connection and try again.",
        { label: "Try again", onClick: retry },
      );
    }
  }, [failed, retry]);

  const settled = view.kind === "items" || view.kind === "empty";
  useEffect(() => {
    if (settled) loadFailure.clear();
  }, [settled]);

  useEffect(() => () => loadFailure.clear(), []);

  const empty = view.kind === "empty";
  useEffect(() => {
    if (!empty) return;
    let stale = false;
    const look = () => load(() => stale);
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") look();
    }, POLL_MS);
    window.addEventListener("focus", look);
    return () => {
      stale = true;
      window.clearInterval(id);
      window.removeEventListener("focus", look);
    };
  }, [empty, load]);

  if (view.kind === "loading" || view.kind === "failed") return null;
  if (view.kind === "empty") return <EmptyLibrary quiet={view.quiet} />;

  // The Items the search leaves: the list the rail's counts and the Tag filter work from, so both follow
  // the search. The filter then narrows it to what the grid shows.
  const matching = itemsMatching(view.items, query);
  const searching = queryWords(query).length > 0;
  const shown = itemsFilteredBy(matching, filter);
  const label = filterLabel(filter);
  const selectedTag = filter.kind === "tag" ? filter.name : undefined;
  const rail = {
    total: matching.length,
    untagged: itemsFilteredBy(matching, { kind: "untagged" }).length,
    tags: tagCounts(matching, selectedTag),
    filter,
    onPick: setFilter,
  };
  const pick = (next: TagFilter) => {
    setFilter(next);
    setPanelOpen(false);
  };
  const clearSearch = () => setQuery("");
  const showAll = () => setFilter(ALL);

  return (
    <>
      <HeaderRowContent>
        <LibrarySearchField query={query} onChange={setQuery} />
      </HeaderRowContent>
      <div className="mx-auto flex w-full max-w-[1440px] gap-6 px-4 sm:px-6">
        <TagRail {...rail} />
        <div className="min-w-0 flex-1 py-8">
          {shown.length === 0 ? (
            <NoMatches
              query={query.trim()}
              filter={label}
              onClear={searching ? clearSearch : showAll}
            />
          ) : (
            <>
              <LibraryHeading
                query={searching ? query.trim() : ""}
                filter={label}
                count={shown.length}
                trailing={<TagsButton open={panelOpen} onToggle={() => setPanelOpen((o) => !o)} />}
                onClear={() => {
                  if (searching) clearSearch();
                  if (!searching || filter.kind !== "all") showAll();
                }}
              />
              {panelOpen && <TagsPanel {...rail} onPick={pick} />}
              {/* Keyed by the search and the filter, so the cards rise in again when either changes. */}
              <LibraryGrid
                key={`${queryWords(query).join(" ")}|${filter.kind}|${selectedTag ?? ""}`}
                items={shown}
              />
            </>
          )}
        </div>
      </div>
    </>
  );
}
