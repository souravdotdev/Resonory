"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { DotsThree, Trash } from "@phosphor-icons/react";
import { flushSync } from "react-dom";
import { DeleteConfirmDialog } from "@/components/delete-confirm-dialog";
import { ApiError, deleteItem } from "@/lib/api";
import { tryFailure } from "@/lib/notify";
import { endSessionOrFail } from "./end-session-or-fail";
import { useSession } from "./session-gate";
import "./item-menu.css";

/** Marks each card's "More actions" button with its Item's id, so focus can find a card after the list changes. */
const MENU_ATTRIBUTE = "data-item-menu";

/** The Item whose button follows `button` on the page, else the one before it; null when it is the only one. */
function neighbourOf(button: HTMLElement | null): string | null {
  const buttons = [...document.querySelectorAll<HTMLElement>(`[${MENU_ATTRIBUTE}]`)];
  const at = button ? buttons.indexOf(button) : -1;
  if (at === -1) return null;
  return (buttons[at + 1] ?? buttons[at - 1])?.getAttribute(MENU_ATTRIBUTE) ?? null;
}

/**
 * Where focus goes once a card has left, so a keyboard User keeps their place: the neighbouring card's
 * button, or, when no card is left, the page's heading (the empty Library's or the no-match one).
 */
function focusAfterRemoval(neighbour: string | null) {
  const next = neighbour
    ? [...document.querySelectorAll<HTMLElement>(`[${MENU_ATTRIBUTE}]`)].find(
        (button) => button.getAttribute(MENU_ATTRIBUTE) === neighbour,
      )
    : document.querySelector<HTMLElement>("h1");
  next?.focus();
}

/**
 * The Item card's menu (DESIGN.md "Item card"): a "More actions" button at the end of the header row that
 * opens a menu whose one entry, a red "Delete Item…", asks to confirm in the delete-confirm dialog. The
 * Item goes for good (Items glossary), and `title` is what the button says it acts on. An Item that is
 * already gone (404) leaves quietly; an ended Session goes to the gate; any other failure is a toast with the
 * API's message, the card staying and the dialog open for another try.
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
  const { endSession } = useSession();
  const trigger = useRef<HTMLButtonElement>(null);
  // Set when "Delete Item…" is picked, so the menu's close handler knows to open the dialog.
  const deleteChosen = useRef(false);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  // A ref beside `busy`: it changes at once, so a second click before the redraw can't send a second request.
  const running = useRef(false);

  // The error toast is this Item's own (each try has its own id, see `tryFailure`), so another card's delete
  // neither clears it nor hides it; it goes when this card does.
  const deleteFailure = useMemo(() => tryFailure(`item-delete-failed:${itemId}`), [itemId]);
  useEffect(() => () => deleteFailure.clear(), [deleteFailure]);

  async function confirm() {
    if (running.current) return;
    running.current = true;
    deleteFailure.begin();
    setBusy(true);
    try {
      await deleteItem(itemId);
    } catch (error) {
      // Already gone is what the User wanted: the card leaves, with nothing said.
      if (!(error instanceof ApiError && error.status === 404)) {
        running.current = false;
        setBusy(false);
        endSessionOrFail(error, endSession, () =>
          deleteFailure.fail(
            error instanceof ApiError
              ? error.message
              : "We couldn't delete this Item just now. It is still in your Library. Check your connection and try again.",
          ),
        );
        return;
      }
    }
    // The card goes at once (not batched), so focus can move to what is left before the User tabs anywhere.
    const neighbour = neighbourOf(trigger.current);
    flushSync(() => onDeleted(itemId));
    focusAfterRemoval(neighbour);
  }

  return (
    <>
      <DropdownMenu.Root>
        <DropdownMenu.Trigger asChild>
          <button
            ref={trigger}
            {...{ [MENU_ATTRIBUTE]: itemId }}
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
              setAsking(true);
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
      {asking && (
        <DeleteConfirmDialog
          // Focus goes back to the button when the dialog closes, whether or not the press focused it.
          returnFocusRef={trigger}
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
