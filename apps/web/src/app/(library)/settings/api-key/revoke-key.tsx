"use client";

import { useEffect, useState } from "react";
import type { ApiKey } from "@resonory/shared/schemas/auth";
import { Button } from "@resonory/ui/button";
import { DeleteConfirmDialog } from "@/components/delete-confirm-dialog";
import { ApiError, revokeApiKey } from "@/lib/api";
import { tryFailure } from "@/lib/notify";
import { useSession } from "../../session-gate";

/** The revoke's error toast. Each try has its own (see `tryFailure`). */
const revokeFailure = tryFailure("api-key-revoke-failed");

/**
 * Revoke, under "Manage": a quiet button (the danger style is only for the confirm) that opens the
 * delete-confirm dialog. Cancelling leaves the key untouched. Confirming revokes it, busy meanwhile, and then
 * tells the page (`onRevoked`). A failure is an error toast and the key stays shown; an ended Session goes to
 * the gate, which signs the User out.
 */
export function RevokeKey({ apiKey, onRevoked }: { apiKey: ApiKey; onRevoked: () => void }) {
  const { endSession } = useSession();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  // The toast belongs to the page: it goes when the page does.
  useEffect(() => () => revokeFailure.clear(), []);

  async function revoke() {
    revokeFailure.begin();
    setBusy(true);
    try {
      await revokeApiKey(apiKey.id);
    } catch (error) {
      setBusy(false);
      setOpen(false);
      if (error instanceof ApiError && error.code === "unauthorized") endSession();
      else
        revokeFailure.fail(
          "We couldn't revoke your API key just now. It is still active. Check your connection and try again.",
        );
      return;
    }
    onRevoked();
  }

  return (
    <>
      <Button variant="quiet" onClick={() => setOpen(true)}>
        Revoke
      </Button>
      {open && (
        <DeleteConfirmDialog
          title="Revoke this API key?"
          confirmLabel="Revoke"
          busyLabel="Revoking…"
          busy={busy}
          onConfirm={revoke}
          onCancel={() => setOpen(false)}
        >
          The extension will stop saving until you add a new key.
        </DeleteConfirmDialog>
      )}
    </>
  );
}
