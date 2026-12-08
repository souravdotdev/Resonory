/** Sends the browser to another address. The one place the app leaves itself, so tests can see where to. */
export function navigateTo(url: string): void {
  window.location.assign(url);
}
