/** A toast that is on screen to use: not one stacked out of sight, nor one on its way out. */
const TOAST = '[data-sonner-toast][data-visible="true"]:not([data-removed="true"])';

/** The toasts on screen, in the order the browser tabs through them. */
export function toastsOnScreen(): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>(TOAST)];
}

export function isInToast(element: Element | null): boolean {
  return Boolean(element?.closest("[data-sonner-toaster]"));
}

/**
 * Focuses an element, also from inside a toast: sonner answers focus leaving its toasts by sending it back to
 * where it came from, so there it takes a second go.
 */
export function moveFocus(element: HTMLElement, options?: FocusOptions) {
  element.focus(options);
  if (document.activeElement !== element) element.focus(options);
}

/**
 * Calls `onGone` when the toast that has focus goes (closed, its action taken, or by itself), which would drop
 * focus to the page, and at once when focus lands in one already going. Returns what stops the watch.
 */
export function watchFocusedToast(onGone: () => void): () => void {
  const observer = new MutationObserver(() => {
    observer.disconnect();
    onGone();
  });
  const onFocusIn = ({ target }: FocusEvent) => {
    observer.disconnect();
    const toast = target instanceof Element && target.closest("[data-sonner-toast]");
    if (!(toast instanceof HTMLElement)) return;
    // sonner marks a toast as removed when its way out begins, and takes it off the page after that. One
    // already marked gives no further sign, so focus can't stay in it.
    if (toast.dataset.removed === "true") onGone();
    else observer.observe(toast, { attributeFilter: ["data-removed"] });
  };
  document.addEventListener("focusin", onFocusIn);
  return () => {
    observer.disconnect();
    document.removeEventListener("focusin", onFocusIn);
  };
}
