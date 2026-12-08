import { DASHBOARD_PATH } from "./routes";

// A stand-in origin to resolve a candidate against: if it resolves anywhere else, it was not a relative path.
const PROBE = "http://resonory.invalid";

/**
 * The same-origin path a visitor may be sent back to after signing in, or null if `raw` is not one.
 * Only a path on this app qualifies (so `//evil.example`, `/\evil.example`, `https://evil.example` and
 * `javascript:` are all refused), and never the sign-in screen itself, which would loop. The result is
 * normalised (`/a/../b` becomes `/b`), so what is returned is what the browser would open.
 */
export function safeReturnPath(raw: string | null | undefined): string | null {
  if (!raw || !raw.startsWith("/")) return null;
  let url: URL;
  try {
    url = new URL(raw, PROBE);
  } catch {
    return null;
  }
  if (url.origin !== PROBE) return null;
  if (url.pathname === "/sign-in" || url.pathname.startsWith("/sign-in/")) return null;
  return url.pathname + url.search + url.hash;
}

/**
 * The sign-in address for a visitor who was after `returnTo`; plain `/sign-in` when there is nothing to
 * return to. The dashboard is where sign-in lands anyway, so asking for it (or the root, which leads there)
 * leaves nothing to remember.
 */
export function signInHref(returnTo: string): string {
  const path = safeReturnPath(returnTo);
  if (path === null || path === "/" || path === DASHBOARD_PATH) return "/sign-in";
  return `/sign-in?next=${encodeURIComponent(path)}`;
}
