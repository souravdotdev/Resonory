import { useCallback, useMemo, useRef, useState } from "react";
import type { ItemCardTag, ItemTagsResponse } from "@resonory/shared/schemas/items";
import { ApiError, tagItem, untagItem } from "@/lib/api";
import { tryFailure } from "@/lib/notify";
import { endSessionOrFail } from "../end-session-or-fail";
import { asTagName } from "../library-tags";
import { useSession } from "../session-gate";

/** The failure toast of one Tag change, so each that fails is told; trying it again replaces only its own. */
const failureOf = (change: string) => tryFailure(`item-tags-failed:${change}`);

/** What the failure toast says. `fallback` is for a failure the API gave no message for. */
function failureMessage(error: unknown, fallback: string): string {
  if (!(error instanceof ApiError)) return fallback;
  if (error.status === 404) {
    return "That Item or Tag is no longer there. It may have been deleted.";
  }
  // An answer without the API's envelope (a proxy's 502, say) has no message of the API's to show.
  return error.code !== null ? error.message : fallback;
}

export interface TagChanges {
  /**
   * Puts a Tag on an Item by name, as the User typed it, and says whether it did. Asked again for the same name
   * while it is on its way, it does nothing.
   */
  add: (itemId: string, name: string) => Promise<boolean>;
  /** Whether a Tag by this name is on its way onto an Item: asked for, and not answered yet. */
  isGoingOn: (itemId: string, name: string) => boolean;
  /** Takes a Tag off an Item, and says whether it did. Asked again while it is on its way, it does nothing. */
  takeOff: (itemId: string, tag: ItemCardTag) => Promise<boolean>;
  /** Whether a Tag is on its way off an Item: asked for, and not answered yet. */
  isComingOff: (itemId: string, tagId: string) => boolean;
  /**
   * Call it when a load of the Item starts. What it returns says, once that load is answered, whether its Tags
   * can be used: not when a change has started or been answered since, as they may be from before it.
   */
  watchLoad: (itemId: string) => () => boolean;
  /** Takes every change's failure toast away. Call it when the view leaves the Item. */
  clearFailures: () => void;
}

/** What tells the changes on their way apart: a Tag coming off by its id, one going on by its Tag name. */
const comingOff = (itemId: string, tagId: string) => `off/${itemId}/${tagId}`;
const goingOn = (itemId: string, name: string) => `on/${itemId}/${asTagName(name)}`;

/**
 * The changes a User makes to their Items' Tags. A change shows only once the API confirms it. Changes to one
 * Item run one after another: each answer is all of its Tags, so answers out of order could bring back a Tag
 * that was taken off. Use it where it outlives the Item view, so a change still reaches the Library, and the
 * next one still waits for it, once the User has moved on. A failure leaves the Tags as they were and is an
 * error toast of its own, also when the User has moved on, as they would take the change as made; an ended Session goes
 * to the gate.
 */
export function useTagChanges(
  /** Called with all of an Item's Tags once the API has changed them. Keep it the same function. */
  onChanged: (itemId: string, tags: ItemTagsResponse) => void,
): TagChanges {
  const { endSession } = useSession();
  /** Each Item's last change, settled or not; it never rejects. */
  const lastChange = useRef(new Map<string, Promise<unknown>>());
  /** How many times a change to each Item has started or been answered. */
  const changeMarks = useRef(new Map<string, number>());
  // A ref beside the state: it changes at once, so a second press before the redraw can't send a second request.
  const running = useRef(new Set<string>());
  /** The changes whose failure toasts have been raised and not taken away. */
  const failed = useRef(new Set<string>());
  const [onTheirWay, setOnTheirWay] = useState<ReadonlySet<string>>(new Set());

  const markChange = useCallback((itemId: string) => {
    changeMarks.current.set(itemId, (changeMarks.current.get(itemId) ?? 0) + 1);
  }, []);

  const watchLoad = useCallback((itemId: string) => {
    const atStart = changeMarks.current.get(itemId);
    return () => changeMarks.current.get(itemId) === atStart;
  }, []);

  const clearFailures = useCallback(() => {
    for (const key of failed.current) failureOf(key).clear();
    failed.current.clear();
  }, []);

  const change = useCallback(
    async (
      key: string,
      itemId: string,
      request: () => Promise<ItemTagsResponse>,
      couldnt: string,
    ) => {
      const failure = failureOf(key);
      failure.begin();
      failed.current.delete(key);
      markChange(itemId);
      const answer = (lastChange.current.get(itemId) ?? Promise.resolve()).then(request);
      lastChange.current.set(
        itemId,
        answer.catch(() => {}),
      );
      try {
        onChanged(itemId, await answer);
        return true;
      } catch (error) {
        endSessionOrFail(error, endSession, () => {
          failed.current.add(key);
          failure.fail(failureMessage(error, couldnt));
        });
        return false;
      } finally {
        markChange(itemId);
      }
    },
    [endSession, markChange, onChanged],
  );

  /** Makes a change unless the same one is still on its way, and keeps note of it until it is answered. */
  const changeOnce = useCallback(
    async (...asked: Parameters<typeof change>) => {
      const [key] = asked;
      if (running.current.has(key)) return false;
      running.current.add(key);
      setOnTheirWay(new Set(running.current));
      const done = await change(...asked);
      running.current.delete(key);
      setOnTheirWay(new Set(running.current));
      return done;
    },
    [change],
  );

  const add = useCallback(
    (itemId: string, name: string) =>
      changeOnce(
        goingOn(itemId, name),
        itemId,
        () => tagItem(itemId, name),
        `We couldn't add “${asTagName(name)}” to the Item just now. Check your connection and try again.`,
      ),
    [changeOnce],
  );

  const takeOff = useCallback(
    (itemId: string, tag: ItemCardTag) =>
      changeOnce(
        comingOff(itemId, tag.id),
        itemId,
        () => untagItem(itemId, tag.id),
        `We couldn't take “${tag.name}” off the Item just now. Check your connection and try again.`,
      ),
    [changeOnce],
  );

  return useMemo(
    () => ({
      add,
      isGoingOn: (itemId, name) => onTheirWay.has(goingOn(itemId, name)),
      takeOff,
      isComingOff: (itemId, tagId) => onTheirWay.has(comingOff(itemId, tagId)),
      watchLoad,
      clearFailures,
    }),
    [add, takeOff, onTheirWay, watchLoad, clearFailures],
  );
}
