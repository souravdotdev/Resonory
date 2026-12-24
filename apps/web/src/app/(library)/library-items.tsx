"use client";

import { useCallback, useEffect, useState } from "react";
import type { ItemCard, ItemTagsResponse } from "@resonory/shared/schemas/items";
import { ApiError, fetchItems } from "@/lib/api";
import { tryFailure } from "@/lib/notify";
import { EmptyLibrary } from "./empty-library";
import { hadItems, rememberHadItems } from "./had-items";
import { useOpenItem } from "./item-view/open-item";
import { LibraryContent } from "./library-content";
import { useSession } from "./session-gate";

const NO_ITEMS: ItemCard[] = [];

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
 * them as a masonry of cards (`LibraryGrid`), with the Item view over them when the address names an Item.
 */
export function LibraryItems() {
  const { endSession, user } = useSession();
  const [view, setView] = useState<View>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);

  // A deleted Item leaves the list at once, the others keeping their order. With none left it is the empty
  // Library, the quiet one: the User has just had Items.
  const removeItem = useCallback(
    (id: string) =>
      setView((current) => {
        if (current.kind !== "items") return current;
        const items = current.items.filter((item) => item.id !== id);
        return items.length > 0
          ? { kind: "items", items }
          : { kind: "empty", quiet: hadItems(user.id) };
      }),
    [user.id],
  );

  // The Item view loads its Item again, which may be newer than the list: it takes its card's place. One that
  // has left the list meanwhile stays out. Its Tags may be older, though, when they were changed as it loaded.
  const updateItem = useCallback(
    (card: ItemCard, tagsAreCurrent: boolean) =>
      setView((current) =>
        current.kind === "items"
          ? {
              kind: "items",
              items: current.items.map((item) => {
                if (item.id !== card.id) return item;
                return tagsAreCurrent ? card : { ...card, tags: item.tags };
              }),
            }
          : current,
      ),
    [],
  );

  // Changed Tags reach the Item's card, and the rail, search and filter, which all read this list. The rest of
  // the card stays: a look at a Processing Item may have brought it up to date meanwhile.
  const updateTags = useCallback(
    (itemId: string, tags: ItemTagsResponse) =>
      setView((current) =>
        current.kind === "items"
          ? {
              kind: "items",
              items: current.items.map((item) => (item.id === itemId ? { ...item, tags } : item)),
            }
          : current,
      ),
    [],
  );

  // "Try again" on the failure toast: this try's toast goes, and the first load runs again from the start.
  const retry = useCallback(() => {
    loadFailure.begin();
    setView({ kind: "loading" });
    setAttempt((count) => count + 1);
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

  // An empty Library has loaded too: an address for an Item is then an unknown one.
  const loaded = view.kind === "items" ? view.items : view.kind === "empty" ? NO_ITEMS : null;
  const openItem = useOpenItem(loaded);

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

  return (
    <LibraryContent
      items={view.items}
      openItem={openItem}
      onLoaded={updateItem}
      onTagsChanged={updateTags}
      onDeleted={removeItem}
    />
  );
}
