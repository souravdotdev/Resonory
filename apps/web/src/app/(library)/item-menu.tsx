"use client";

import { useEffect, useRef } from "react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { DotsThree, Trash } from "@phosphor-icons/react";
import { ITEM_MENU_ATTRIBUTE, menuButtonOf } from "./focus-after-removal";
import { useItemDeletion } from "./use-item-deletion";
import "./item-menu.css";

/**
 * The Item card's menu (DESIGN.md "Item card"): a "More actions" button at the end of the header row that
 * opens a menu whose one entry, a red "Delete Item…", starts Item deletion (`useItemDeletion`). `title` is
 * what the button says it acts on.
 */
export function ItemMenu({
  itemId,
  title,
  onDeleted,
}: {
  itemId: string;
  title: string;
  /** Called once the API has deleted the Item (or it was already gone), so the Library can drop its card and move focus on. */
  onDeleted: (itemId: string) => void;
}) {
  const trigger = useRef<HTMLButtonElement>(null);
  // Set when "Delete Item…" is picked, so the menu's close handler knows to ask.
  const deleteChosen = useRef(false);
  const { askToDelete, confirmation, clearFailure } = useItemDeletion({ itemId, onDeleted });

  // A failure's toast goes with the card: a card that leaves (a search hides it, the page is left) takes it
  // away. A card the Library only deals into another column after a delete is unmounted and mounted again in
  // the same render, so the check waits a tick and finds it back.
  useEffect(
    () => () => {
      setTimeout(() => {
        if (!menuButtonOf(itemId)) clearFailure();
      }, 0);
    },
    [clearFailure, itemId],
  );

  return (
    <>
      <DropdownMenu.Root>
        <DropdownMenu.Trigger asChild>
          <button
            ref={trigger}
            {...{ [ITEM_MENU_ATTRIBUTE]: itemId }}
            type="button"
            aria-label={`More actions for ${title}`}
            // 40px to press, pulled into the 20px header row so the card does not grow.
            className="-mx-2.5 -my-2.5 grid size-10 cursor-pointer place-items-center rounded-full text-text-secondary outline-offset-0 outline-text-heading transition-colors duration-150 ease-spring hover:bg-fill-hover hover:text-text-heading focus-visible:outline-2 focus-visible:outline-solid data-[state=open]:bg-fill-hover data-[state=open]:text-text-heading"
          >
            <DotsThree size={20} aria-hidden />
          </button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content
            align="end"
            sideOffset={4}
            collisionPadding={16}
            // Choosing Delete opens the dialog only once the menu has closed: while it is open, the menu's
            // focus trap would pull focus out of the dialog. The dialog, not the button, then takes focus.
            onCloseAutoFocus={(event) => {
              if (!deleteChosen.current) return;
              deleteChosen.current = false;
              event.preventDefault();
              // The button itself, whether or not the press focused it.
              askToDelete(trigger.current);
            }}
            className="item-menu z-20 w-48 rounded-[14px] bg-surface-strong p-1.5 font-sans shadow-[0_24px_48px_-16px_rgb(0_0_0/0.6),0_2px_8px_rgb(0_0_0/0.35)]"
          >
            <DropdownMenu.Item
              onSelect={() => {
                deleteChosen.current = true;
              }}
              className="flex h-9 cursor-pointer items-center gap-2 rounded-[10px] px-3 text-sm/5 text-danger outline-none select-none data-[highlighted]:bg-fill-hover"
            >
              <Trash size={16} aria-hidden />
              Delete Item…
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
      {confirmation}
    </>
  );
}
