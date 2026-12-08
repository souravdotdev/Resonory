"use client";

import { useCallback, useEffect, useState } from "react";
import { ListItemsResponseSchema, type ItemCard } from "@resonory/shared/schemas/items";
import { ApiError, fetchItems } from "@/lib/api";
import { CHROME_WEB_STORE_URL } from "./extension-link";

/*
 * The logic every variant shares, so the variants differ in presentation, teaching model and motion and
 * never in behaviour: which of the three states the Library is in, and what the extension action does.
 */

/** What the harness forces. "live" asks the API; the rest are fixed so every state can be looked at. */
export type Forced = "live" | "first-run" | "emptied" | "with-items";

export const FORCED: { id: Forced; label: string }[] = [
  { id: "live", label: "Live API" },
  { id: "first-run", label: "First-run" },
  { id: "emptied", label: "Emptied" },
  { id: "with-items", label: "With Items" },
];

export type LibraryView =
  | { kind: "loading" }
  | { kind: "failed"; needsSession: boolean }
  | { kind: "first-run" }
  | { kind: "emptied" }
  | { kind: "items"; items: ItemCard[] };

/** What every variant gets: the quieter "nothing here" version or the first-run one, and the install address override. */
export interface VariantProps {
  quiet: boolean;
  installUrl: string | null;
}

// Fixtures go through the shared schema, so they can't drift from the contract.
const FIXTURE_ITEMS: ItemCard[] = ListItemsResponseSchema.parse({
  items: [
    {
      id: "fx-1",
      sourceUrl: "https://example.com/a-field-guide-to-slow-reading",
      type: "article",
      status: "ready",
      title: "A field guide to slow reading",
      description: null,
      thumbnailUrl: null,
      failureMessage: null,
      createdAt: "2026-04-02T09:00:00.000Z",
      tags: [],
    },
    {
      id: "fx-2",
      sourceUrl: "https://example.com/notes-on-keeping-a-commonplace-book",
      type: "article",
      status: "processing",
      title: null,
      description: null,
      thumbnailUrl: null,
      failureMessage: null,
      createdAt: "2026-04-01T09:00:00.000Z",
      tags: [],
    },
  ],
  nextCursor: null,
}).items;

/** How often an empty Library looks again for a first Item, besides when the window regains focus. */
const POLL_MS = 10_000;

/**
 * Which state the Library is in. In "live" it reads the API and, while it is empty, looks again when the
 * window regains focus and every 10 seconds, so the first Item replaces the empty state without a reload.
 *
 * The "had Items and deleted them all" signal does not exist in the API today. The prototype takes it from
 * the harness ("emptied"); a live empty list is always taken as a first run.
 */
export function useLibraryView(forced: Forced): LibraryView {
  const [live, setLive] = useState<LibraryView>({ kind: "loading" });

  const load = useCallback(() => {
    fetchItems().then(
      (list) =>
        setLive(
          list.items.length > 0 ? { kind: "items", items: list.items } : { kind: "first-run" },
        ),
      (error: unknown) =>
        setLive({
          kind: "failed",
          needsSession: error instanceof ApiError && error.code === "unauthorized",
        }),
    );
  }, []);

  const watching = forced === "live";
  const empty = live.kind === "first-run";

  useEffect(() => {
    if (watching) load();
  }, [watching, load]);

  useEffect(() => {
    if (!watching || !empty) return;
    const onFocus = () => load();
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") load();
    }, POLL_MS);
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearInterval(id);
      window.removeEventListener("focus", onFocus);
    };
  }, [watching, empty, load]);

  if (forced === "first-run") return { kind: "first-run" };
  if (forced === "emptied") return { kind: "emptied" };
  if (forced === "with-items") return { kind: "items", items: FIXTURE_ITEMS };
  return live;
}

/**
 * The "Add to Chrome" action. With a store address it opens it in a new tab; without one (today) it says,
 * calmly, that the extension isn't on the Chrome Web Store yet, so the action is never dead.
 */
export function useExtensionAction(override: string | null) {
  const [notice, setNotice] = useState<string | null>(null);
  const url = override ?? CHROME_WEB_STORE_URL;

  const open = useCallback(() => {
    if (url) {
      window.open(url, "_blank", "noopener,noreferrer");
      setNotice(null);
    } else {
      setNotice("The Resonory extension isn't on the Chrome Web Store yet.");
    }
  }, [url]);

  return { open, notice };
}
