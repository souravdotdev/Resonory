import { afterAll, afterEach } from "vitest";
import { waitFor } from "@testing-library/react";
import { toast } from "sonner";

export { Toaster } from "@/components/toaster";

// sonner captures the pointer when a press starts on a toast (to drag it away); jsdom has no pointer capture.
Element.prototype.setPointerCapture ??= () => {};
Element.prototype.releasePointerCapture ??= () => {};

// sonner keeps its toasts in module state, and a new Toaster replays the active ones: dismiss them so no
// toast leaks into the next test. sonner tells its Toaster of a dismissal by id a frame later, by which time it
// could be the next test's, showing a new toast under the same id: that frame passes here first. (The frame
// function is taken now, as a test may leave the clock faked.)
const nextFrame = window.requestAnimationFrame.bind(window);
afterEach(async () => {
  toast.dismiss();
  await new Promise((resolve) => nextFrame(resolve));
});

// A toast dismissed in a file's last test has a removal timer still running when the file ends, and it would
// fire after Vitest has torn the DOM down ("window is not defined", reported as an unhandled error that
// fails the whole run). Waiting out sonner's 200ms once per file lets it fire while the DOM is still there.
afterAll(async () => {
  toast.dismiss();
  await new Promise((resolve) => setTimeout(resolve, 400));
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

/** A toast's text: exactly this string, or matching this pattern (a toast with an action also holds the action's label). */
type ToastMatch = string | RegExp;

function describeMismatch(expected: ToastMatch[]): string | null {
  const texts = toastTexts();
  const same =
    texts.length === expected.length &&
    texts.every((text, i) => {
      const want = expected[i]!;
      return typeof want === "string" ? text === want : want.test(text);
    });
  return same ? null : `toasts on screen: ${JSON.stringify(texts)}, wanted ${expected.join(" | ")}`;
}

/**
 * Waits until exactly these toasts have been on screen, unchanged, for half a second. Two tries of the same
 * action show the same message, so matching once proves little: the last try's toast alone also matches,
 * until the next try's arrives and it leaves, and while both are up there are two. Waiting for the screen to
 * hold still gets past that however slow the machine is (a toast's exit animation and removal timers
 * stretch under load, so a fixed pause can end with both still showing), while a toast that was lost never
 * lets the screen settle on the expected one and fails when the time runs out.
 */
export async function toastsSettleTo(expected: ToastMatch[], timeoutMs = 5000) {
  const stableMs = 500;
  const started = Date.now();
  let matchingSince: number | null = null;
  let mismatch: string | null = null;
  while (Date.now() - started < timeoutMs) {
    mismatch = describeMismatch(expected);
    if (mismatch === null) {
      matchingSince ??= Date.now();
      if (Date.now() - matchingSince >= stableMs) return;
    } else {
      matchingSince = null;
    }
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  throw new Error(mismatch ?? "the toasts kept changing and never held still");
}

/** Waits until no toast is left on screen. */
export function toastsGone() {
  return waitFor(() => {
    if (toastTexts().length > 0)
      throw new Error(`toasts still showing: ${toastTexts().join(" | ")}`);
  });
}
