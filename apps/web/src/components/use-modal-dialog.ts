import { useEffect, useEffectEvent, useRef } from "react";
import type { MouseEvent, RefObject } from "react";

const FOCUSABLE = [
  "button:not([disabled])",
  "[href]",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(", ");

interface OpenDialog {
  panel: HTMLElement;
  onEscape: () => void;
}

/**
 * The open dialogs, the top one last. They share one key listener and one scroll lock, so only the top dialog
 * answers the keyboard and the page scrolls again only once none is left, in whatever order they close.
 */
const openDialogs: OpenDialog[] = [];
let pageOverflow = "";

/** Whether a dialog is open, so the page's own keyboard shortcuts can leave its keys alone. */
export function isDialogOpen(): boolean {
  return openDialogs.length > 0;
}

function push(dialog: OpenDialog) {
  if (openDialogs.length === 0) {
    pageOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKeyDown);
  }
  openDialogs.push(dialog);
}

function remove(dialog: OpenDialog) {
  openDialogs.splice(openDialogs.indexOf(dialog), 1);
  if (openDialogs.length === 0) {
    document.body.style.overflow = pageOverflow;
    document.removeEventListener("keydown", onKeyDown);
  }
}

/** On the document, not the panel: focus falls to the page when the focused button is disabled or goes away. */
function onKeyDown(event: KeyboardEvent) {
  const top = openDialogs.at(-1);
  if (!top || event.defaultPrevented) return;
  if (event.key === "Escape") {
    event.preventDefault();
    top.onEscape();
  } else if (event.key === "Tab") {
    keepTabInside(top.panel, event);
  }
}

function keepTabInside(panel: HTMLElement, event: KeyboardEvent) {
  const stops = [...panel.querySelectorAll<HTMLElement>(FOCUSABLE)];
  const first = stops[0];
  const last = stops[stops.length - 1];
  const active = document.activeElement;
  const atEdge =
    active === (event.shiftKey ? first : last) || active === panel || !panel.contains(active);
  if (!first || !last) {
    event.preventDefault();
    panel.focus();
  } else if (atEdge) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
  }
}

interface ModalDialogOptions {
  /** The element that opened the dialog, which takes focus back when it closes. */
  returnFocusRef: RefObject<HTMLElement | null>;
  /** The User asked to close it: Escape while this was the top dialog, or a press on its scrim. */
  onDismiss: () => void;
}

/**
 * What every modal dialog does while it is on the page. Focus moves in when it opens, to the
 * `[data-autofocus]` element or else the panel, and Tab stays inside; the page behind doesn't scroll; focus
 * returns to `returnFocusRef` when it closes (when that is still on the page: its owner moves focus on if it
 * is not). Dialogs stack: the last one opened is on top and is the only one Escape and Tab reach. Put
 * `panelRef` and `tabIndex={-1}` on the panel and `onScrimMouseDown` on the scrim around it, and open the
 * dialog by rendering it.
 */
export function useModalDialog({ returnFocusRef, onDismiss }: ModalDialogOptions) {
  const panelRef = useRef<HTMLDivElement>(null);
  const dismiss = useEffectEvent(onDismiss);

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    const dialog: OpenDialog = { panel, onEscape: () => dismiss() };
    push(dialog);
    (panel.querySelector<HTMLElement>("[data-autofocus]") ?? panel).focus();
    return () => {
      remove(dialog);
      const opener = returnFocusRef.current;
      if (opener?.isConnected) opener.focus();
    };
  }, [returnFocusRef]);

  function onScrimMouseDown(event: MouseEvent) {
    if (event.target !== event.currentTarget) return;
    // The press would otherwise move focus to the page, after closing has returned it to the opener.
    event.preventDefault();
    onDismiss();
  }

  return { panelRef, onScrimMouseDown };
}
