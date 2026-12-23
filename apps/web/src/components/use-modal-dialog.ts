import { useEffect, useEffectEvent, useRef } from "react";
import type { MouseEvent, RefObject } from "react";
import { isInToast, moveFocus, toastsOnScreen, watchFocusedToast } from "./toast-focus";

const FOCUSABLE = [
  "button:not([disabled])",
  "[href]",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "iframe",
  '[tabindex]:not([tabindex="-1"])',
].join(", ");

interface OpenDialog {
  panel: HTMLElement;
  onEscape: () => void;
  onOtherKey: (event: KeyboardEvent) => void;
}

/**
 * The open dialogs, the top one last. They share one key listener and one scroll lock, so only the top dialog
 * answers the keyboard and the page scrolls again only once none is left, in whatever order they close.
 */
const openDialogs: OpenDialog[] = [];
let pageOverflow = "";
let pagePadding = "";
let stopWatchingToasts = () => {};

/** Whether a dialog is open, so the page's own keyboard shortcuts can leave its keys alone. */
export function isDialogOpen(): boolean {
  return openDialogs.length > 0;
}

function push(dialog: OpenDialog) {
  if (openDialogs.length === 0) {
    // The page's scrollbar goes with its scroll. Where it takes room, padding takes its place, so the page
    // behind doesn't widen and the Library's cards aren't dealt into columns again.
    const scrollbar = window.innerWidth - document.documentElement.clientWidth;
    ({ overflow: pageOverflow, paddingRight: pagePadding } = document.body.style);
    document.body.style.overflow = "hidden";
    document.body.style.paddingRight = `${scrollbar}px`;
    document.addEventListener("keydown", onKeyDown);
    stopWatchingToasts = watchFocusedToast(focusTopPanel);
  }
  openDialogs.push(dialog);
}

function remove(dialog: OpenDialog) {
  openDialogs.splice(openDialogs.indexOf(dialog), 1);
  if (openDialogs.length === 0) {
    document.body.style.overflow = pageOverflow;
    document.body.style.paddingRight = pagePadding;
    document.removeEventListener("keydown", onKeyDown);
    stopWatchingToasts();
  }
}

function focusTopPanel() {
  const top = openDialogs.at(-1);
  if (top) moveFocus(top.panel, { preventScroll: true });
}

/** On the document, not the panel: focus falls to the page when the focused button is disabled or goes away. */
function onKeyDown(event: KeyboardEvent) {
  const top = openDialogs.at(-1);
  if (!top || event.defaultPrevented) return;
  if (event.key === "Escape") {
    event.preventDefault();
    // From a toast it only steps back into the dialog: neither the dialog nor the toast's message is lost.
    if (isInToast(document.activeElement)) focusTopPanel();
    else top.onEscape();
  } else if (event.key === "Tab") {
    keepTabInside(top.panel, event);
  } else {
    top.onOtherKey(event);
  }
}

function stopsIn(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(FOCUSABLE)];
}

/** What Tab goes round while a dialog is open: its panel, then the toasts, which lie over every dialog. */
function tabRing(panel: HTMLElement) {
  const inPanel = stopsIn(panel);
  const inToasts = toastsOnScreen().flatMap((toast) => [toast, ...stopsIn(toast)]);
  return { inPanel, inToasts, all: [...inPanel, ...inToasts] };
}

/** Moves Tab on where the browser would take it out of the ring; between two stops side by side it is left to the browser. */
function keepTabInside(panel: HTMLElement, event: KeyboardEvent) {
  const { inPanel, inToasts, all } = tabRing(panel);
  const active = document.activeElement as HTMLElement;
  const at = all.indexOf(active);
  // Focus is on something in the panel that is no stop, such as the space around a player.
  if (at === -1 && active !== panel && panel.contains(active)) return;

  const edges = event.shiftKey ? [inPanel[0], inToasts[0]] : [inPanel.at(-1), inToasts.at(-1)];
  if (at !== -1 && !edges.includes(active)) return;
  event.preventDefault();
  const next = event.shiftKey ? all.at(at === -1 ? -1 : at - 1) : all[(at + 1) % all.length];
  moveFocus(next ?? panel);
}

/**
 * Puts an unseen stop on each side of the panel that sends focus on round the ring (`tabRing`), and returns
 * what takes them away. Keys pressed inside a frame (a provider's player) never reach this page, so
 * `keepTabInside` can't hold a Tab that leaves one: the browser moves focus itself, and lands on these.
 */
function guardEdges(panel: HTMLElement): () => void {
  const guard = (next: () => HTMLElement | undefined) => {
    const stop = document.createElement("span");
    stop.tabIndex = 0;
    stop.setAttribute("aria-hidden", "true");
    // Out of the flow, so it takes no place in the scrim's layout.
    stop.style.cssText = "position:fixed;outline:none;pointer-events:none";
    stop.addEventListener("focus", () => moveFocus(next() ?? panel));
    return stop;
  };
  const before = guard(() => tabRing(panel).all.at(-1));
  const after = guard(() => {
    const { inPanel, inToasts } = tabRing(panel);
    return inToasts[0] ?? inPanel[0];
  });
  panel.before(before);
  panel.after(after);
  return () => {
    before.remove();
    after.remove();
  };
}

/** Focuses an element, scrolling to it only when none of it is on screen, so the page keeps its place. */
function focusInPlace(element: HTMLElement) {
  const { top, bottom } = element.getBoundingClientRect();
  moveFocus(element, { preventScroll: bottom > 0 && top < window.innerHeight });
}

interface ModalDialogOptions {
  /**
   * The element that opened the dialog, which takes focus back when it closes; or a function that finds it
   * then, for an opener that may have been drawn anew in the meantime.
   */
  returnFocus: RefObject<HTMLElement | null> | (() => HTMLElement | null);
  /** The User asked to close it: Escape while this was the top dialog, or a press on its scrim. */
  onDismiss: () => void;
  /**
   * A key other than Escape and Tab, pressed while this was the top dialog. It comes wherever focus is, also
   * once it has fallen to the page.
   */
  onKeyDown?: (event: KeyboardEvent) => void;
}

/**
 * What every modal dialog does while it is on the page. Focus moves in when it opens, to the
 * `[data-autofocus]` element or else the panel, and Tab stays inside, past a player's frame too; the page
 * behind doesn't scroll; focus returns to `returnFocus` when it closes (when that is still on the page: its
 * owner moves focus on if it is not). Dialogs stack: the last one opened is on top and is the only one Escape
 * and Tab reach. Put `panelRef` and `tabIndex={-1}` on the panel and `onScrimMouseDown` on the scrim around
 * it, and open the dialog by rendering it.
 *
 * Toasts lie over every dialog and take part: Tab goes from the top dialog's end through them and back to its
 * start, Escape in one steps back to that dialog, and so does focus when the toast it is in goes.
 */
export function useModalDialog({
  returnFocus,
  onDismiss,
  onKeyDown: onOtherKey,
}: ModalDialogOptions) {
  const panelRef = useRef<HTMLDivElement>(null);
  const dismiss = useEffectEvent(onDismiss);
  const otherKey = useEffectEvent((event: KeyboardEvent) => onOtherKey?.(event));
  const giveFocusBack = useEffectEvent(() => {
    const opener = typeof returnFocus === "function" ? returnFocus() : returnFocus.current;
    if (opener?.isConnected) focusInPlace(opener);
  });

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    const dialog: OpenDialog = {
      panel,
      onEscape: () => dismiss(),
      onOtherKey: (event) => otherKey(event),
    };
    push(dialog);
    const removeGuards = guardEdges(panel);
    moveFocus(panel.querySelector<HTMLElement>("[data-autofocus]") ?? panel);
    return () => {
      removeGuards();
      remove(dialog);
      giveFocusBack();
    };
  }, []);

  function onScrimMouseDown(event: MouseEvent) {
    if (event.target !== event.currentTarget) return;
    // The second press of a double click on the opener lands here, on the dialog the first one opened.
    if (event.detail > 1) return;
    // The press would otherwise move focus to the page, after closing has returned it to the opener.
    event.preventDefault();
    onDismiss();
  }

  return { panelRef, onScrimMouseDown };
}
