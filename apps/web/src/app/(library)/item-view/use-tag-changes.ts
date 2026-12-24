import { useCallback, useMemo, useRef, useState } from "react";
import type { ItemCardTag, ItemTagsResponse } from "@resonory/shared/schemas/items";
import { untagItem } from "@/lib/api";

export interface TagChanges {
  /** Takes a Tag off an Item. Asked again while it is on its way, it does nothing. */
  takeOff: (itemId: string, tag: ItemCardTag) => Promise<void>;
  /** Whether a Tag is on its way off an Item: asked for, and not answered yet. */
  isComingOff: (itemId: string, tagId: string) => boolean;
}

const linkOf = (itemId: string, tagId: string) => `${itemId}/${tagId}`;

/**
 * The changes a User makes to their Items' Tags. A change shows only once the API confirms it. Changes to one
 * Item run one after another: each answer is all of its Tags, so answers out of order could bring back a Tag
 * that was taken off. Use it where it outlives the Item view, so a change still reaches the Library, and the
 * next one still waits for it, once the User has moved on.
 */
export function useTagChanges(
  /** Called with all of an Item's Tags once the API has changed them. Keep it the same function. */
  onChanged: (itemId: string, tags: ItemTagsResponse) => void,
): TagChanges {
  /** Each Item's last change, settled or not; it never rejects. */
  const lastChange = useRef(new Map<string, Promise<unknown>>());
  // A ref beside the state: it changes at once, so a second press before the redraw can't send a second request.
  const running = useRef(new Set<string>());
  const [comingOff, setComingOff] = useState<ReadonlySet<string>>(new Set());

  const change = useCallback(
    async (itemId: string, request: () => Promise<ItemTagsResponse>) => {
      const answer = (lastChange.current.get(itemId) ?? Promise.resolve()).then(request);
      lastChange.current.set(
        itemId,
        answer.catch(() => {}),
      );
      onChanged(itemId, await answer);
    },
    [onChanged],
  );

  const takeOff = useCallback(
    async (itemId: string, tag: ItemCardTag) => {
      const link = linkOf(itemId, tag.id);
      if (running.current.has(link)) return;
      running.current.add(link);
      setComingOff(new Set(running.current));
      await change(itemId, () => untagItem(itemId, tag.id));
      running.current.delete(link);
      setComingOff(new Set(running.current));
    },
    [change],
  );

  return useMemo(
    () => ({
      takeOff,
      isComingOff: (itemId, tagId) => comingOff.has(linkOf(itemId, tagId)),
    }),
    [takeOff, comingOff],
  );
}
