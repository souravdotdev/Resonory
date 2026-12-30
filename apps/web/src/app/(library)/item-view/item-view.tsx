"use client";

import { useId, useLayoutEffect, useRef, useState } from "react";
import type { MouseEvent } from "react";
import { createPortal } from "react-dom";
import type { ItemCard } from "@resonory/shared/schemas/items";
import { useModalDialog } from "@/components/use-modal-dialog";
import { cardLinkOf } from "../focus-after-removal";
import { ItemDetails } from "./item-details";
import { ItemMedia } from "./item-media";
import { stepOnArrowKey, stepsFrom } from "./item-steps";
import { ItemTags } from "./item-tags";
import { ItemText } from "./item-text";
import { closeItem } from "./open-item";
import type { TagChanges } from "./use-tag-changes";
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
 * itself scrolls and takes focus when it opens, so the up and down arrow keys and Space scroll it straight
 * away. The view moves through the Items in `shown`, from the open one's place in `items`.
 */
export function ItemView({
  item,
  items,
  shown,
  tagChanges,
  announcerId,
  beginLoad,
  onDeleted,
}: {
  item: ItemCard;
  /** The whole Library, in the order the grid shows it. */
  items: ItemCard[];
  /** What the search and Tag filter leave of it. */
  shown: ItemCard[];
  /** Kept by the Library, so a change outlives the view it was made in. */
  tagChanges: TagChanges;
  /** The Library's live region for Tag changes, which outlives the view. */
  announcerId: string;
  /**
   * The Item is being loaded again. What it returns takes the Item as the API has it now, for the Library to
   * show in place of the card it loaded.
   */
  beginLoad: (itemId: string) => (card: ItemCard) => void;
  onDeleted: (itemId: string) => void;
}) {
  const titleId = useId();
  const steps = stepsFrom(items, shown, item.id);
  const { panelRef, onScrimMouseDown } = useModalDialog({
    returnFocus: () => cardOrHeading(item.id),
    onDismiss: closeItem,
    onKeyDown: (event) => stepOnArrowKey(event, panelRef.current, steps),
  });

  const [tagFieldOpen, setTagFieldOpen] = useState(false);
  const pressClosesField = useRef(false);

  // A press on the Scrim beside the open Tag field closes only the field, with focus on the view as after a
  // press inside it. A mouse press closes it before its `mousedown` comes, so its `pointerdown` looks first.
  function onScrimPress(event: MouseEvent) {
    if (event.target !== event.currentTarget || !pressClosesField.current) {
      onScrimMouseDown(event);
      return;
    }
    pressClosesField.current = false;
    event.preventDefault();
    panelRef.current?.focus({ preventScroll: true });
  }

  // Another Item starts from its top. What led here may be disabled now (the button, at the last Item) or gone
  // with the Item before (an arrow key pressed on a Tag's ×), which would drop focus out of the view, so the
  // view takes it.
  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    panel.scrollTop = 0;
    if (document.activeElement?.matches("body, :disabled")) panel.focus();
  }, [item.id, panelRef]);

  return createPortal(
    <div
      className="item-view-scrim fixed inset-0 z-50 grid place-items-center bg-black/60 lg:p-8"
      onPointerDownCapture={() => {
        pressClosesField.current = tagFieldOpen;
      }}
      onMouseDown={onScrimPress}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        // Screen readers leave out what is outside a modal dialog, and so would miss it.
        aria-owns={announcerId}
        tabIndex={-1}
        className="item-view-panel h-dvh w-full overflow-y-auto overscroll-contain bg-surface-card outline-none lg:h-auto lg:max-h-[calc(100dvh-64px)] lg:max-w-[720px] lg:rounded-[14px] lg:shadow-[0_0_0_1px_rgb(0_0_0/0.4),0_40px_80px_-24px_rgb(0_0_0/0.9)]"
      >
        <div className="sticky top-0 z-10 flex h-14 items-center justify-between gap-1 border-b border-hairline bg-surface-card px-4">
          <ViewBarStart {...steps} />
          {/* Keyed, so a delete confirmation goes with its Item and never comes to ask about the next one. */}
          <ViewBarEnd key={item.id} item={item} onDeleted={onDeleted} />
        </div>
        <ItemMedia key={item.id} item={item} />
        <div className="relative flex flex-col gap-6 px-4 py-6 sm:px-6">
          <ItemDetails item={item} titleId={titleId} />
          <ItemTags
            key={`tags:${item.id}`}
            item={item}
            tagChanges={tagChanges}
            onFieldOpenChange={setTagFieldOpen}
          />
          <ItemText key={`text:${item.id}`} itemId={item.id} beginLoad={beginLoad} />
        </div>
      </div>
    </div>,
    document.body,
  );
}
