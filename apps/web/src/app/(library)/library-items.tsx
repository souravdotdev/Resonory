"use client";

import { useEffect, useState } from "react";
import { Card } from "@resonory/ui/card";
import type { ItemCard } from "@resonory/shared/schemas/items";
import { ApiError, fetchItems } from "@/lib/api";
import { itemTypeLabel } from "@/lib/item-type-label";
import { useSession } from "./session-gate";

/**
 * The User's newest Items, fetched in the browser (the Session cookie lives there, ADR 0003). If the API
 * says the Session has ended mid-use, the gate sends the User to sign-in; any other failure is an error.
 * Placeholder list until the Library grid slice.
 */
export function LibraryItems() {
  const { endSession } = useSession();
  const [items, setItems] = useState<ItemCard[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let stale = false;
    fetchItems().then(
      (list) => {
        if (!stale) setItems(list.items);
      },
      (error: unknown) => {
        if (stale) return;
        if (error instanceof ApiError && error.code === "unauthorized") endSession();
        else setFailed(true);
      },
    );
    return () => {
      stale = true;
    };
  }, [endSession]);

  if (failed) {
    return (
      <p role="alert" className="text-[15px] leading-6 text-text-body">
        We couldn&apos;t load your Library just now. Try again in a moment.
      </p>
    );
  }
  if (items === null) return null;
  if (items.length === 0) {
    return <p>Nothing saved yet — head to Save to paste your first link.</p>;
  }

  return (
    <ul style={{ listStyle: "none", padding: 0, display: "grid", gap: "0.75rem" }}>
      {items.map((item) => (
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
