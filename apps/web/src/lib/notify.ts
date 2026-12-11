import { toast } from "sonner";

/**
 * How the web app tells the User something went wrong: an error toast (the root layout's `Toaster`), never
 * a message inside the page. Each failure has a stable `id`, so a re-render, a strict-mode double effect or
 * a retry replaces its toast rather than stacking another, and `clearFailure` takes it away once the same
 * action works. A failure stays until it is closed, with the close button; an optional action sits beside it.
 */
export function showFailure(
  id: string,
  message: string,
  action?: { label: string; onClick: () => void },
) {
  toast.error(message, {
    id,
    duration: Infinity,
    closeButton: true,
    action: action ?? undefined,
  });
}

/** Takes a failure's toast away: its action worked, was started again, or the screen it belongs to is gone. */
export function clearFailure(id: string) {
  toast.dismiss(id);
}

/** The tries made so far, by the `base` of the `tryFailure` that made them. */
const attempts = new Map<string, number>();

/**
 * The error toast for something the User can try again (sign out, save, start Google sign-in, re-check the
 * Session). Each try gets its own toast id, and the previous try's toast goes when a new try begins.
 *
 * Why not one stable id: sonner takes a dismissed toast off screen a frame or two later, and a toast raised
 * under the same id inside that window is taken off with it. A local API answers a retry in about that
 * long, so a retry that failed at once showed nothing. An id of its own per try means the old toast's
 * removal can never reach the new one.
 *
 * The count of tries is kept here by `base`, not inside the returned object, so a second `tryFailure` for the
 * same `base` (a card that remounts when the Library deals its columns again) carries on from the toast on
 * screen and can still clear it.
 */
export function tryFailure(base: string) {
  const id = () => `${base}:${attempts.get(base) ?? 0}`;
  return {
    /** A new try starts: the last try's toast goes, and this try's failure will have an id of its own. */
    begin() {
      clearFailure(id());
      attempts.set(base, (attempts.get(base) ?? 0) + 1);
    },
    /** This try failed. */
    fail(message: string, action?: { label: string; onClick: () => void }) {
      showFailure(id(), message, action);
    },
    /** This try's toast goes: it worked, or the screen it belongs to is gone. */
    clear() {
      clearFailure(id());
    },
  };
}

/** A plain, non-error toast: it fades after a few seconds. The same `id` shows it once, however often it is raised. */
export function showNotice(id: string, message: string) {
  toast(message, { id });
}
