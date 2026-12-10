"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { ItemCard } from "@resonory/shared/schemas/items";
import { focusAfterRemoval, neighbourIn } from "./focus-after-removal";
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
 * The Items, newest first, as a masonry: as many columns as fit, each Item in the shortest column. Nothing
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
  // The rise is for the first draw. After a delete the cards are dealt again and some change column, which
  // remounts them: they must stay where they are, not rise in a second time.
  const [rising, setRising] = useState(true);
  const columns = columnCountFor(width ?? 0);
  const stacks = useMemo(
    () => (width === null ? [] : placeInColumns(items, columns, columnWidthFor(width, columns))),
    [items, columns, width],
  );
  const position = new Map(items.map((item, index) => [item.id, index]));

  // The card goes at once (not batched), so focus can move to what is left before the User tabs anywhere. The
  // neighbour is picked from the list, in Library order, not from the page, where the columns interleave.
  function handleDeleted(itemId: string) {
    const neighbour = neighbourIn(items, itemId);
    flushSync(() => {
      setRising(false);
      onDeleted(itemId);
    });
    focusAfterRemoval(neighbour);
  }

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
                rise={rising && index < RISE_COUNT ? index : undefined}
                onDeleted={handleDeleted}
              />
            );
          })}
        </div>
      ))}
    </section>
  );
}
