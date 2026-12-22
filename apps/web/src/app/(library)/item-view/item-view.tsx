"use client";

import { useId } from "react";
import { createPortal } from "react-dom";
import type { ItemCard } from "@resonory/shared/schemas/items";
import { useModalDialog } from "@/components/use-modal-dialog";
import { cardLinkOf } from "../focus-after-removal";
import { ItemDetails } from "./item-details";
import { ItemMedia } from "./item-media";
import { ItemText } from "./item-text";
import { closeItem } from "./open-item";
import { ViewBarEnd } from "./view-bar-end";
import { ViewBarStart } from "./view-bar-start";
import "./item-view.css";

/** Where focus goes when the view closes: the Item's card, or the heading when the search or filter hides it. */
function cardOrHeading(itemId: string): HTMLElement | null {
  return cardLinkOf(itemId) ?? document.querySelector<HTMLElement>("h1");
}

/**
 * The Item view (DESIGN.md "Item view"): one Item in a modal over the Library, a full-screen sheet below
 * 1024px. One column: the bar, fixed at the top, then the media and the details in one scroll. The panel
 * itself scrolls and takes focus when it opens, so the arrow keys and Space scroll it straight away.
 */
export function ItemView({ item }: { item: ItemCard }) {
  const titleId = useId();
  const { panelRef, onScrimMouseDown } = useModalDialog({
    returnFocus: () => cardOrHeading(item.id),
    onDismiss: closeItem,
  });

  return createPortal(
    <div
      className="item-view-scrim fixed inset-0 z-50 grid place-items-center bg-black/60 lg:p-8"
      onMouseDown={onScrimMouseDown}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="item-view-panel h-dvh w-full overflow-y-auto overscroll-contain bg-surface-card outline-none lg:h-auto lg:max-h-[calc(100dvh-64px)] lg:max-w-[720px] lg:rounded-[14px] lg:shadow-[0_0_0_1px_rgb(0_0_0/0.4),0_40px_80px_-24px_rgb(0_0_0/0.9)]"
      >
        <div className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b border-hairline bg-surface-card px-4">
          <ViewBarStart />
          <ViewBarEnd item={item} />
        </div>
        <ItemMedia item={item} />
        <div className="flex flex-col gap-6 px-4 py-6 sm:px-6">
          <ItemDetails item={item} titleId={titleId} />
          <ItemText key={item.id} itemId={item.id} />
        </div>
      </div>
    </div>,
    document.body,
  );
}
