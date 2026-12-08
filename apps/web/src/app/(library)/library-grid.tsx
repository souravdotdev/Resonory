"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ItemCard } from "@resonory/shared/schemas/items";
import { ItemCardView } from "./item-card-view";
import { GAP, columnCountFor, columnWidthFor, placeInColumns } from "./library-layout";
import "./library-grid.css";

/** How many of the first cards rise in. */
const RISE_COUNT = 10;

/** The grid's width, kept current on resize. 0 until measured, and where there is no layout or no `ResizeObserver` (jsdom). */
function useWidth(ref: React.RefObject<HTMLElement | null>): number {
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    setWidth(element.getBoundingClientRect().width);
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setWidth(entry.contentRect.width);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
  return width;
}

/** The Items, newest first, as a masonry: as many columns as fit, each Item in the shortest column. */
export function LibraryGrid({ items }: { items: ItemCard[] }) {
  const ref = useRef<HTMLElement>(null);
  const width = useWidth(ref);
  const columns = columnCountFor(width);
  const stacks = useMemo(
    () => placeInColumns(items, columns, columnWidthFor(width, columns)),
    [items, columns, width],
  );
  const order = new Map(items.map((item, i) => [item.id, i]));

  return (
    <section ref={ref} aria-label="Items" className="flex items-start" style={{ gap: GAP }}>
      {stacks.map((stack, c) => (
        <div key={c} className="flex min-w-0 flex-1 flex-col" style={{ gap: GAP }}>
          {stack.map((item) => {
            const i = order.get(item.id)!;
            return <ItemCardView key={item.id} item={item} rise={i < RISE_COUNT ? i : undefined} />;
          })}
        </div>
      ))}
    </section>
  );
}
