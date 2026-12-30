"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import type { ItemCard } from "@resonory/shared/schemas/items";
import { ItemCardView } from "./item-card-view";
import { GAP, columnCountFor, columnWidthFor, placeInColumns } from "./library-layout";
import "./library-grid.css";

/** How many of the first cards rise in. */
const RISE_COUNT = 10;

/**
 * The grid's width, kept current on resize; null until first measured. It is measured in a layout effect,
 * before the browser paints, so the cards are first drawn in the right columns. Where there is no layout
 * or no `ResizeObserver` (jsdom) the first measure, 0, stays and the grid falls back to one column.
 */
function useWidth(ref: React.RefObject<HTMLElement | null>): number | null {
  const [width, setWidth] = useState<number | null>(null);
  useLayoutEffect(() => {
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

/**
 * The Items, in the order given, as a masonry: as many columns as fit, each Item in the shortest column. Nothing
 * is drawn until the width is known, so the cards' rise never runs on a one-column guess that then reflows.
 */
export function LibraryGrid({
  items,
  onDeleted,
}: {
  items: ItemCard[];
  onDeleted: (itemId: string) => void;
}) {
  const ref = useRef<HTMLElement>(null);
  const width = useWidth(ref);
  // The rise is for the first draw. When a card goes (a delete) or changes (its Item's view loaded it again)
  // the cards are dealt again and some change column, which remounts them: they must stay where they are, not
  // rise in a second time. Items added after them (found by meaning) change nothing about the first ones, which
  // finish their rise; the added ones are simply there. A search or a filter draws a new grid.
  const [firstItems] = useState(items);
  const rising =
    items.length >= firstItems.length && firstItems.every((item, index) => item === items[index]);
  const riseCount = rising ? Math.min(RISE_COUNT, firstItems.length) : 0;
  const columns = columnCountFor(width ?? 0);
  const stacks = useMemo(
    () => (width === null ? [] : placeInColumns(items, columns, columnWidthFor(width, columns))),
    [items, columns, width],
  );
  const position = new Map(items.map((item, index) => [item.id, index]));

  return (
    <section ref={ref} aria-label="Items" className="flex items-start" style={{ gap: GAP }}>
      {stacks.map((stack, column) => (
        <div key={column} className="flex min-w-0 flex-1 flex-col" style={{ gap: GAP }}>
          {stack.map((item) => {
            const index = position.get(item.id)!;
            return (
              <ItemCardView
                key={item.id}
                item={item}
                rise={index < riseCount ? index : undefined}
                onDeleted={onDeleted}
              />
            );
          })}
        </div>
      ))}
    </section>
  );
}
