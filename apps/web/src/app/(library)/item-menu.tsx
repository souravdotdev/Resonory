"use client";

import { useRef, useState } from "react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { DotsThree, Trash } from "@phosphor-icons/react";
import { DeleteConfirmDialog } from "@/components/delete-confirm-dialog";
import { deleteItem } from "@/lib/api";
import "./item-menu.css";

/**
 * The Item card's menu (DESIGN.md "Item card"): a "More actions" button at the end of the header row that
 * opens a menu whose one entry, a red "Delete Item…", asks to confirm in the delete-confirm dialog. The
 * Item goes for good (Items glossary), and `title` is what the button says it acts on.
 */
export function ItemMenu({
  itemId,
  title,
  onDeleted,
}: {
  itemId: string;
  title: string;
  /** Called once the API has deleted the Item, so the Library can drop its card. */
  onDeleted: (itemId: string) => void;
}) {
  const trigger = useRef<HTMLButtonElement>(null);
  // The element focus returns to when the dialog closes: the button, whether or not the press focused it.
  const opener = useRef<HTMLElement | null>(null);
  const chose = useRef(false);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const running = useRef(false);

  async function confirm() {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    try {
      await deleteItem(itemId);
    } catch {
      // Showing why it failed is the next step; for now the dialog stays open, ready for another try.
      running.current = false;
      setBusy(false);
      return;
    }
    onDeleted(itemId);
  }

  return (
    <>
      <DropdownMenu.Root>
        <DropdownMenu.Trigger asChild>
          <button
            ref={trigger}
            type="button"
            aria-label={`More actions for ${title}`}
            // 40px to press, pulled into the 20px header row so the card does not grow.
            className="-mx-2.5 -my-2.5 grid size-10 cursor-pointer place-items-center rounded-full text-text-secondary outline-offset-0 outline-text-heading transition-colors duration-150 ease-spring hover:bg-fill-hover hover:text-text-heading focus-visible:outline-2 focus-visible:outline-solid data-[state=open]:bg-fill-hover data-[state=open]:text-text-heading"
          >
            <DotsThree size={20} weight="bold" aria-hidden />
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
              if (!chose.current) return;
              chose.current = false;
              event.preventDefault();
              opener.current = trigger.current;
              setAsking(true);
            }}
            className="item-menu z-20 w-48 rounded-[14px] bg-surface-strong p-1.5 font-sans shadow-[0_24px_48px_-16px_rgb(0_0_0/0.6),0_2px_8px_rgb(0_0_0/0.35)]"
          >
            <DropdownMenu.Item
              onSelect={() => {
                chose.current = true;
              }}
              className="flex h-9 cursor-pointer items-center gap-2 rounded-[10px] px-3 text-sm/5 text-danger outline-none select-none data-[highlighted]:bg-fill-hover"
            >
              <Trash size={16} aria-hidden />
              Delete Item…
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
      {asking && (
        <DeleteConfirmDialog
          returnFocusRef={opener}
          title="Delete this Item?"
          confirmLabel="Delete Item"
          busyLabel="Deleting…"
          busy={busy}
          onConfirm={() => void confirm()}
          onCancel={() => setAsking(false)}
        >
          This Item, its Thumbnail and its Tags go for good. This can&rsquo;t be undone.
        </DeleteConfirmDialog>
      )}
    </>
  );
}
