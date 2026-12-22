import { useEffect, useRef } from "react";
import type { KeyboardEvent, RefObject } from "react";

const FOCUSABLE = [
  "button:not([disabled])",
  "[href]",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(", ");

interface ModalDialogOptions {
  /** The element that opened the dialog, which takes focus back when it closes. */
  returnFocusRef: RefObject<HTMLElement | null>;
  /** Escape was pressed. */
  onEscape: () => void;
}

/**
 * What every modal dialog does while it is on the page. Focus moves in when it opens, to the
 * `[data-autofocus]` element, and Tab stays inside; the page behind doesn't scroll; focus returns to
 * `returnFocusRef` when it closes (when that is still on the page: its owner moves focus on if it is not).
 * Put `panelRef`, `onKeyDown` and `tabIndex={-1}` on the panel, and open the dialog by rendering it.
 */
export function useModalDialog({ returnFocusRef, onEscape }: ModalDialogOptions) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    panelRef.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
      const opener = returnFocusRef.current;
      if (opener?.isConnected) opener.focus();
    };
  }, [returnFocusRef]);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.stopPropagation();
      onEscape();
      return;
    }
    if (event.key !== "Tab") return;
    const panel = panelRef.current;
    if (!panel) return;
    const stops = [...panel.querySelectorAll<HTMLElement>(FOCUSABLE)];
    const first = stops[0];
    const last = stops[stops.length - 1];
    const active = document.activeElement;
    if (!first || !last) {
      event.preventDefault();
      panel.focus();
    } else if (event.shiftKey && (active === first || active === panel)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (active === last || active === panel)) {
      event.preventDefault();
      first.focus();
    }
  }

  return { panelRef, onKeyDown };
}
