"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, Copy } from "@phosphor-icons/react";
import { Button } from "@resonory/ui/button";
import { showFailure } from "@/lib/notify";
import type { ApiKeyInfo } from "./fake-key-store";

/** "December 5 2026": the exact day with the year, as DESIGN.md writes a saved date. */
export function formatDay(date: Date): string {
  return date
    .toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })
    .replace(",", "");
}

/** "42 minutes ago", or "Not used yet": whether the extension has connected. */
export function formatLastUsed(date: Date | null): string {
  if (!date) return "Not used yet";
  const minutes = Math.max(1, Math.round((Date.now() - date.getTime()) / 60_000));
  const rtf = new Intl.RelativeTimeFormat("en", { numeric: "always" });
  if (minutes < 60) return rtf.format(-minutes, "minute");
  if (minutes < 60 * 24) return rtf.format(-Math.round(minutes / 60), "hour");
  return rtf.format(-Math.round(minutes / (60 * 24)), "day");
}

/** The key's start with an ellipsis: all that is left of it once it has been shown. */
export function keyStart(info: ApiKeyInfo): string {
  return `${info.start}…`;
}

/** DESIGN.md's `button-danger`: Raised fill, Red label and a 1px Red edge; hover steps the fill down to Card. */
export function DangerButton({ children, ...props }: React.ComponentProps<"button">) {
  return (
    <Button
      variant="secondary"
      {...props}
      className="border-danger! text-danger! enabled:hover:bg-surface-card disabled:border-danger/40! disabled:text-danger/60!"
    >
      {children}
    </Button>
  );
}

/**
 * Copy for the one-time key. The label swaps to "Copied" for two seconds, with a live region for screen
 * readers; a refused clipboard is a toast, never text in the page.
 */
export function CopyButton({ value, autoFocus = false }: { value: string; autoFocus?: boolean }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      showFailure(
        "api-key-copy-failed",
        "We couldn't copy the key. Select it and copy it by hand.",
      );
    }
  }

  return (
    <>
      <Button
        variant="secondary"
        onClick={copy}
        className="min-w-[104px]"
        data-autofocus={autoFocus || undefined}
      >
        {copied ? (
          <Check size={20} weight="bold" className="text-success" aria-hidden />
        ) : (
          <Copy size={20} aria-hidden />
        )}
        {copied ? "Copied" : "Copy"}
      </Button>
      <span role="status" className="sr-only">
        {copied ? "API key copied to the clipboard" : ""}
      </span>
    </>
  );
}

/**
 * The full key, read-only and selected whole on focus. One family, not monospace (DESIGN.md: a key is
 * language like any other value). `highlighted` is the Raised fill and brighter edge DESIGN.md gives a
 * field in focus, here to say "this is the thing to copy".
 */
export function KeyField({
  value,
  highlighted = false,
  label = "Your new API key",
}: {
  value: string;
  highlighted?: boolean;
  label?: string;
}) {
  return (
    <input
      readOnly
      aria-label={label}
      value={value}
      onFocus={(e) => e.currentTarget.select()}
      className={[
        "h-10 w-full min-w-0 rounded-[10px] border px-3 text-[15px]/6 text-text-heading outline-offset-2 outline-text-heading focus-visible:outline-2 focus-visible:outline-solid",
        "[transition:border-color_150ms_var(--ease-spring)]",
        highlighted
          ? "border-[#f0f0f099] bg-surface-strong"
          : "border-control-border bg-surface-card hover:border-text-muted",
      ].join(" ")}
    />
  );
}

/**
 * A modal on the native `<dialog>`: top layer, focus trapped, the page behind inert, focus returned to the
 * opener on close. Escape and a click on the scrim ask to close (`onClose`), which the owner may ignore
 * (while a request runs). Focus lands on the element marked `data-autofocus` when it opens.
 */
export function Modal({
  open,
  onClose,
  role,
  labelledBy,
  describedBy,
  children,
}: {
  open: boolean;
  onClose: () => void;
  role: "dialog" | "alertdialog";
  labelledBy: string;
  describedBy?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      dialog.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={ref}
      role={role}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      className="proto-dialog"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="rounded-[14px] bg-surface-card p-6 text-text-body shadow-[0_0_0_1px_rgb(0_0_0/0.4),0_40px_80px_-24px_rgb(0_0_0/0.9)]">
        {children}
      </div>
    </dialog>
  );
}

/**
 * DESIGN.md's delete-confirm dialog, for Revoke: a modal alertdialog, Cancel focused first, Escape and the
 * scrim cancel, a danger confirm that reads "Revoking…" while it runs. Below 640px the actions stretch,
 * Revoke on top.
 */
export function RevokeDialog({
  open,
  busy,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <Modal
      open={open}
      onClose={() => {
        if (!busy) onCancel();
      }}
      role="alertdialog"
      labelledBy="revoke-title"
      describedBy="revoke-body"
    >
      <h2 id="revoke-title" className="text-xl/[26px] font-[525] text-text-heading">
        Revoke this API key?
      </h2>
      <p id="revoke-body" className="mt-2 text-[15px]/6">
        The extension will stop saving Items until you add a new API key. This can&apos;t be undone.
      </p>
      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button data-autofocus variant="quiet" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
        <DangerButton onClick={onConfirm} disabled={busy}>
          {busy ? "Revoking…" : "Revoke"}
        </DangerButton>
      </div>
    </Modal>
  );
}
