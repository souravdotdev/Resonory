"use client";

import { useState } from "react";
import type { ApiKey } from "@resonory/shared/schemas/auth";
import { Button } from "@resonory/ui/button";
import { DeleteConfirmDialog } from "@/components/delete-confirm-dialog";

/**
 * Revoke, under "Manage": a quiet button (the danger style is only for the confirm) that opens the
 * delete-confirm dialog. Cancelling leaves the key untouched.
 */
export function RevokeKey({ apiKey }: { apiKey: ApiKey }) {
  const [open, setOpen] = useState(false);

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
          busy={false}
          onConfirm={() => {}}
          onCancel={() => setOpen(false)}
        >
          The extension will stop saving until you add a new key.
        </DeleteConfirmDialog>
      )}
    </>
  );
}
