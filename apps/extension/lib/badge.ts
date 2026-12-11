import { browser } from "wxt/browser";

const SUCCESS_COLOR = "#16a34a"; // green
const FAILURE_COLOR = "#dc2626"; // red
const SUCCESS_BADGE_DURATION_MS = 3000;

/** What the User is told when the API says their key is revoked, unknown or expired. */
export const KEY_FAILURE_MESSAGE = "Key no longer works, make a new one in Settings";

// An empty title puts the icon's tooltip back to the extension's name.
const DEFAULT_TITLE = "";

/** The red `!` badge, with `title` in the icon's tooltip. It stays until the next click. */
async function showRedBang(title: string): Promise<void> {
  await browser.action.setBadgeBackgroundColor({ color: FAILURE_COLOR });
  await browser.action.setBadgeText({ text: "!" });
  await browser.action.setTitle({ title });
}

/** A missing key or any other save failure stays visible until the next click. */
export function showFailureBadge(): Promise<void> {
  return showRedBang(DEFAULT_TITLE);
}

/** The same red badge, with the reason and the fix in the icon's tooltip. Stays until the next click. */
export function showKeyFailureBadge(): Promise<void> {
  return showRedBang(KEY_FAILURE_MESSAGE);
}

/** A successful save flashes green, then clears itself so the icon returns to its resting state. */
export async function showSuccessBadge(): Promise<void> {
  await browser.action.setBadgeBackgroundColor({ color: SUCCESS_COLOR });
  await browser.action.setBadgeText({ text: "✓" });
  await browser.action.setTitle({ title: DEFAULT_TITLE });
  setTimeout(() => {
    void browser.action.setBadgeText({ text: "" });
  }, SUCCESS_BADGE_DURATION_MS);
}

export async function clearBadge(): Promise<void> {
  await browser.action.setBadgeText({ text: "" });
}
