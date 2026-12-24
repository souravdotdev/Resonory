import { useCallback, useMemo, useRef, useState } from "react";
import type { ItemCardTag, ItemTagsResponse } from "@resonory/shared/schemas/items";
import { ApiError, untagItem } from "@/lib/api";
import { tryFailure } from "@/lib/notify";
import { endSessionOrFail } from "../end-session-or-fail";
import { useSession } from "../session-gate";

/** The failure toast of a Tag change. One for all Items: only one Item is open at a time, and it goes with its view. */
const changeFailure = tryFailure("item-tags-failed");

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
  /** Takes a Tag off an Item, and says whether it did. Asked again while it is on its way, it does nothing. */
  takeOff: (itemId: string, tag: ItemCardTag) => Promise<boolean>;
  /** Whether a Tag is on its way off an Item: asked for, and not answered yet. */
  isComingOff: (itemId: string, tagId: string) => boolean;
  /**
   * Call it when a load of the Item starts. What it returns says, once that load is answered, whether its Tags
   * can be used: not when a change has started or been answered since, as they may be from before it.
   */
  watchLoad: (itemId: string) => () => boolean;
  /** Takes the failure toast away. Call it when the view leaves the Item. */
  clearFailure: () => void;
}

const linkOf = (itemId: string, tagId: string) => `${itemId}/${tagId}`;

/**
 * The changes a User makes to their Items' Tags. A change shows only once the API confirms it. Changes to one
 * Item run one after another: each answer is all of its Tags, so answers out of order could bring back a Tag
 * that was taken off. Use it where it outlives the Item view, so a change still reaches the Library, and the
 * next one still waits for it, once the User has moved on. A failure leaves the Tags as they were and is an
 * error toast, also when the User has moved on, as they would take the change as made; an ended Session goes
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
  const [comingOff, setComingOff] = useState<ReadonlySet<string>>(new Set());

  const markChange = useCallback((itemId: string) => {
    changeMarks.current.set(itemId, (changeMarks.current.get(itemId) ?? 0) + 1);
  }, []);

  const watchLoad = useCallback((itemId: string) => {
    const atStart = changeMarks.current.get(itemId);
    return () => changeMarks.current.get(itemId) === atStart;
  }, []);

  const change = useCallback(
    async (itemId: string, request: () => Promise<ItemTagsResponse>, couldnt: string) => {
      changeFailure.begin();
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
        endSessionOrFail(error, endSession, () =>
          changeFailure.fail(failureMessage(error, couldnt)),
        );
        return false;
      } finally {
        markChange(itemId);
      }
    },
    [endSession, markChange, onChanged],
  );

  const takeOff = useCallback(
    async (itemId: string, tag: ItemCardTag) => {
      const link = linkOf(itemId, tag.id);
      if (running.current.has(link)) return false;
      running.current.add(link);
      setComingOff(new Set(running.current));
      const done = await change(
        itemId,
        () => untagItem(itemId, tag.id),
        `We couldn't take “${tag.name}” off the Item just now. Check your connection and try again.`,
      );
      running.current.delete(link);
      setComingOff(new Set(running.current));
      return done;
    },
    [change],
  );

  return useMemo(
    () => ({
      takeOff,
      isComingOff: (itemId, tagId) => comingOff.has(linkOf(itemId, tagId)),
      watchLoad,
      clearFailure: changeFailure.clear,
    }),
    [takeOff, comingOff, watchLoad],
  );
}
