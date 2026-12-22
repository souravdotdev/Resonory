"use client";

import { useEffect, useId } from "react";
import type { ReactNode, RefObject } from "react";
import { createPortal } from "react-dom";
import { Button } from "@resonory/ui/button";
import { useModalDialog } from "./use-modal-dialog";
import "./delete-confirm-dialog.css";

interface DeleteConfirmDialogProps {
  /** The element that opened the dialog, which takes focus back when it closes. Set it from the click on the trigger. */
  returnFocusRef: RefObject<HTMLElement | null>;
  title: string;
  /** The consequence, in plain words. */
  children: ReactNode;
  confirmLabel: string;
  /** The confirm button's label while the action runs ("Revoking…"). */
  busyLabel: string;
  busy: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * The delete-confirm dialog (DESIGN.md): a modal `alertdialog` over a flat scrim, on `useModalDialog`. Focus
 * starts on Cancel; Escape and a click on the scrim cancel; focus returns to `returnFocusRef`, the element
 * that opened it. The confirm is the danger button and shows `busyLabel` while the action runs, during which
 * nothing can cancel it. Open it by rendering it.
 */
export function DeleteConfirmDialog({
  returnFocusRef,
  title,
  children,
  confirmLabel,
  busyLabel,
  busy,
  onConfirm,
  onCancel,
}: DeleteConfirmDialogProps) {
  const titleId = useId();
  const descriptionId = useId();
  const cancel = () => {
    if (!busy) onCancel();
  };
  const { panelRef, onKeyDown } = useModalDialog({ returnFocusRef, onEscape: cancel });

  // The busy buttons are disabled, which would drop focus to the page behind: keep it in the dialog.
  useEffect(() => {
    if (busy) panelRef.current?.focus();
  }, [busy, panelRef]);

  return createPortal(
    <div
      className="dialog-scrim fixed inset-0 z-50 grid place-items-center bg-black/60 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) cancel();
      }}
    >
      <div
        ref={panelRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        className="dialog-panel w-[400px] max-w-full rounded-[14px] bg-surface-card p-6 shadow-[0_0_0_1px_rgb(0_0_0/0.4),0_40px_80px_-24px_rgb(0_0_0/0.9)] outline-none"
      >
        <h2 id={titleId} className="text-xl/[26px] font-[525] text-text-heading">
          {title}
        </h2>
        <p id={descriptionId} className="mt-2 text-[15px]/6 text-text-body">
          {children}
        </p>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="quiet" data-autofocus onClick={onCancel} disabled={busy}>
            Cancel
          </Button>
          <Button variant="danger" onClick={onConfirm} disabled={busy}>
            {busy ? busyLabel : confirmLabel}
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
