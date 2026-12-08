import { afterEach } from "vitest";
import { waitFor } from "@testing-library/react";
import { toast } from "sonner";

export { Toaster } from "@/components/toaster";

// sonner captures the pointer when a press starts on a toast (to drag it away); jsdom has no pointer capture.
Element.prototype.setPointerCapture ??= () => {};
Element.prototype.releasePointerCapture ??= () => {};

// sonner keeps its toasts in module state, and a new Toaster replays the active ones: dismiss them so no
// toast leaks into the next test.
afterEach(() => {
  toast.dismiss();
});

/** The toasts on screen, by their text: what a User reads in them. */
export function toastTexts(): string[] {
  return [...document.querySelectorAll("[data-sonner-toast]")].map((t) => t.textContent ?? "");
}

/** The toasts on screen that are errors, by their text. */
export function errorToastTexts(): string[] {
  return [...document.querySelectorAll('[data-sonner-toast][data-type="error"]')].map(
    (t) => t.textContent ?? "",
  );
}

/** Waits until no toast is left on screen. */
export function toastsGone() {
  return waitFor(() => {
    if (toastTexts().length > 0)
      throw new Error(`toasts still showing: ${toastTexts().join(" | ")}`);
  });
}
