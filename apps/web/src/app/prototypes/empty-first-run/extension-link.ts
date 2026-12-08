/**
 * Where "Add to Chrome" goes. There is no Chrome Web Store listing yet, so this is deliberately unset:
 * set it to the listing's address once it exists and every variant's action starts opening it in a new
 * tab. While it is null the action answers with a calm "not on the Chrome Web Store yet" line instead.
 * (The harness's `?installUrl=` can stand in for it to try the action; it takes https addresses only.)
 */
export const CHROME_WEB_STORE_URL: string | null = null;
