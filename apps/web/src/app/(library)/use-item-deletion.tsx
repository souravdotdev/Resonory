import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { flushSync } from "react-dom";
import { DeleteConfirmDialog } from "@/components/delete-confirm-dialog";
import { ApiError, deleteItem } from "@/lib/api";
import { tryFailure } from "@/lib/notify";
import { endSessionOrFail } from "./end-session-or-fail";
import { menuButtonOf } from "./focus-after-removal";
import { useSession } from "./session-gate";

/** Shown when the delete failed without a message from the API: the request never got there, or got a reply that isn't one of its own. */
const COULDNT_DELETE =
  "We couldn't delete this Item just now. It is still in your Library. Check your connection and try again.";

interface ItemDeletion {
  /** Opens the confirmation. Focus returns to `opener` when it closes. */
  askToDelete: (opener: HTMLElement | null) => void;
  /** The confirmation while it is open. Render it anywhere: it draws over the page. */
  confirmation: ReactNode;
}

/**
 * Item deletion (Items glossary), for any screen that offers it: it asks to confirm in the delete-confirm
 * dialog and then deletes the Item for good. An Item that is already gone (404) counts as deleted; an ended
 * Session goes to the gate; any other failure is a toast with the API's message, the dialog staying open for
 * another try.
 */
export function useItemDeletion({
  itemId,
  onDeleted,
}: {
  itemId: string;
  /** Called once the API has deleted the Item (or it was already gone) and the confirmation has closed, so the caller can drop the Item and move focus on. */
  onDeleted: (itemId: string) => void;
}): ItemDeletion {
  const { endSession } = useSession();
  const opener = useRef<HTMLElement>(null);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  // A ref beside `busy`: it changes at once, so a second click before the redraw can't send a second request.
  const running = useRef(false);

  // The error toast is this Item's own (each try has its own id, see `tryFailure`), so another Item's delete
  // neither clears it nor hides it. It stays until closed, and goes with the card: a card that leaves (a search
  // hides it, the page is left) takes it away. A card the Library only deals into another column after a delete
  // is unmounted and mounted again in the same render, so the check waits a tick and finds it back.
  const deleteFailure = useMemo(() => tryFailure(`item-delete-failed:${itemId}`), [itemId]);
  useEffect(
    () => () => {
      setTimeout(() => {
        if (!menuButtonOf(itemId)) deleteFailure.clear();
      }, 0);
    },
    [deleteFailure, itemId],
  );

  async function confirm() {
    if (running.current) return;
    running.current = true;
    deleteFailure.begin();
    setBusy(true);
    try {
      await deleteItem(itemId);
    } catch (error) {
      // Already gone is what the User wanted: it counts as deleted, with nothing said.
      if (!(error instanceof ApiError && error.status === 404)) {
        running.current = false;
        setBusy(false);
        endSessionOrFail(error, endSession, () =>
          deleteFailure.fail(
            // An answer without the API's envelope (a proxy's 502, say) has no message of the API's to show.
            error instanceof ApiError && error.code !== null ? error.message : COULDNT_DELETE,
          ),
        );
        return;
      }
    }
    running.current = false;
    // At once (not batched), so the dialog has given focus back before the caller moves it.
    flushSync(() => {
      setBusy(false);
      setAsking(false);
    });
    onDeleted(itemId);
  }

  return {
    askToDelete(from) {
      opener.current = from;
      setAsking(true);
    },
    confirmation: asking && (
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
    ),
  };
}
