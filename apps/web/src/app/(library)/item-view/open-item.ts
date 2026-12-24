import { useEffect, useSyncExternalStore } from "react";
import type { ItemCard } from "@resonory/shared/schemas/items";
import { showNotice } from "@/lib/notify";
import { DASHBOARD_PATH } from "@/lib/routes";

const ITEM_PARAM = "item";

/** Marks a history entry the Library opened a view with, so the entry before it is the Library without one. */
const OPENED_HERE = "openedFromLibrary";

const listeners = new Set<() => void>();
// Closing goes back in history, which the browser finishes a moment later. The view is closed from the start.
let goingBack = false;

function notify() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("popstate", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("popstate", listener);
  };
}

function openItemId(): string | null {
  return goingBack ? null : new URLSearchParams(window.location.search).get(ITEM_PARAM);
}

/** The Library's address with this Item's view open, or with none; the rest of the address stays as it is. */
function addressWith(itemId: string | null): string {
  const params = new URLSearchParams(window.location.search);
  if (itemId === null) params.delete(ITEM_PARAM);
  else params.set(ITEM_PARAM, itemId);
  const search = params.toString();
  return window.location.pathname + (search && `?${search}`);
}

/** The address of an Item's view, for a link to it. */
export function itemAddress(itemId: string): string {
  return `${DASHBOARD_PATH}?${ITEM_PARAM}=${encodeURIComponent(itemId)}`;
}

/** Opens an Item's view: a new history entry, so Back closes it again. */
export function openItem(itemId: string) {
  if (goingBack) return;
  // The browser would scroll the Library back to where this entry was left, after closing has brought the card
  // of an Item moved to into view. The page behind an open view doesn't scroll, so there is nothing to restore.
  // `useOpenItem` sets it back when the Library is left.
  window.history.scrollRestoration = "manual";
  window.history.pushState({ [OPENED_HERE]: true }, "", addressWith(itemId));
  notify();
}

function goBack() {
  goingBack = true;
  window.addEventListener(
    "popstate",
    () => {
      goingBack = false;
      notify();
    },
    { once: true },
  );
  window.history.back();
}

/**
 * Moves the open view to another Item. It replaces the history entry, still marked if the Library opened the
 * view, so one Back closes the view however many Items were looked at.
 */
export function moveToItem(itemId: string) {
  if (openItemId() === null) return;
  const openedHere = window.history.state?.[OPENED_HERE];
  window.history.replaceState(openedHere ? { [OPENED_HERE]: true } : null, "", addressWith(itemId));
  notify();
}

/**
 * Closes the open view at once and takes its address away. A view opened from the Library goes back to the
 * entry it was opened from, so Forward opens it again; one the visitor arrived at has no such entry, so its
 * address is replaced.
 */
export function closeItem() {
  if (openItemId() === null) return;
  if (window.history.state?.[OPENED_HERE]) goBack();
  else window.history.replaceState(null, "", addressWith(null));
  notify();
}

/**
 * Takes the view on from an Item, if it is still the one open: to `nextId`, or closed when there is none.
 */
export function moveOnFrom(itemId: string, nextId: string | null) {
  if (openItemId() !== itemId) return;
  if (nextId === null) closeItem();
  else moveToItem(nextId);
}

/**
 * Closes a deleted Item's view, if it is still the one open. Unlike `closeItem` it also takes the address out
 * of the entry it leaves, so Forward has no deleted Item to go to.
 */
export function closeDeletedItem(itemId: string) {
  if (openItemId() !== itemId) return;
  const openedHere = Boolean(window.history.state?.[OPENED_HERE]);
  window.history.replaceState(null, "", addressWith(null));
  if (openedHere) goBack();
  notify();
}

/**
 * The Item whose view is open, or null. Which one it is lives in the address (`/dashboard?item=<id>`), kept
 * with the browser's history API rather than the router, so the Library is not loaded again and keeps its
 * search and Tag filter (root ADR 0008). `items` is the whole Library, null until it has loaded. An address
 * for an Item that isn't in it (deleted, or another User's) says so and leaves the Library.
 */
export function useOpenItem(items: ItemCard[] | null): ItemCard | null {
  const itemId = useSyncExternalStore(subscribe, openItemId, () => null);
  const item = items?.find(({ id }) => id === itemId) ?? null;
  const unknown = items !== null && itemId !== null && item === null;

  useEffect(() => {
    if (!unknown) return;
    showNotice("item-not-found", "That Item isn't in your Library. It may have been deleted.");
    closeItem();
  }, [unknown]);

  // New history entries take this setting over from the one before, so the next page would keep "manual".
  useEffect(
    () => () => {
      window.history.scrollRestoration = "auto";
    },
    [],
  );

  return item;
}
