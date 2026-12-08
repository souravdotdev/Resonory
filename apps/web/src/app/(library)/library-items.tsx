"use client";

import { useCallback, useEffect, useState } from "react";
import { Card } from "@resonory/ui/card";
import type { ItemCard } from "@resonory/shared/schemas/items";
import { ApiError, fetchItems } from "@/lib/api";
import { clearFailure, showFailure } from "@/lib/notify";
import { itemTypeLabel } from "@/lib/item-type-label";
import { EmptyLibrary } from "./empty-library";
import { hadItems, rememberHadItems } from "./had-items";
import { useSession } from "./session-gate";

/** How often an empty Library looks again for its first Item, besides when the window regains focus. */
const POLL_MS = 10_000;

/** The one error toast for the first load, so a re-run of the effect never stacks another. */
const LOAD_FAILED_TOAST = "library-load-failed";

type View =
  | { kind: "loading" }
  | { kind: "failed" }
  | { kind: "empty"; quiet: boolean }
  | { kind: "items"; items: ItemCard[] };

/**
 * The User's newest Items, fetched in the browser (the Session cookie lives there, ADR 0003). If the API
 * says the Session has ended mid-use, the gate sends the User to sign-in; any other failure is an error toast.
 * With no Items it shows the empty Library: the first run for a new User, the quieter version for one who
 * had Items on this device (`had-items.ts`). While empty it looks again when the window regains focus and
 * every ten seconds, so the first Item replaces the empty state without a reload. Placeholder list until
 * the Library grid slice.
 */
export function LibraryItems() {
  const { endSession, user } = useSession();
  const [view, setView] = useState<View>({ kind: "loading" });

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
  }, [load]);

  // The first load failing is an error toast over an empty page; it clears if the Library later shows.
  const failed = view.kind === "failed";
  useEffect(() => {
    if (failed)
      showFailure(
        LOAD_FAILED_TOAST,
        "We couldn't load your Library just now. Try again in a moment.",
      );
    else clearFailure(LOAD_FAILED_TOAST);
    return () => clearFailure(LOAD_FAILED_TOAST);
  }, [failed]);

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
    <ul style={{ listStyle: "none", padding: 0, display: "grid", gap: "0.75rem" }}>
      {view.items.map((item) => (
        <li key={item.id}>
          <Card>
            <strong>{item.title ?? item.sourceUrl}</strong>
            <div style={{ fontSize: "0.85rem", opacity: 0.7 }}>
              {[itemTypeLabel(item.type), item.status].filter(Boolean).join(" · ")}
            </div>
          </Card>
        </li>
      ))}
    </ul>
  );
}
