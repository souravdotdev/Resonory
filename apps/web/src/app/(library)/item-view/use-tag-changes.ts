import { useCallback, useMemo } from "react";
import type { ItemCardTag, ItemTagsResponse } from "@resonory/shared/schemas/items";
import { untagItem } from "@/lib/api";

export interface TagChanges {
  /** Takes a Tag off an Item. */
  takeOff: (itemId: string, tag: ItemCardTag) => Promise<void>;
}

/** The changes a User makes to their Items' Tags. A change shows only once the API confirms it. */
export function useTagChanges(
  /** Called with all of an Item's Tags once the API has changed them. */
  onChanged: (itemId: string, tags: ItemTagsResponse) => void,
): TagChanges {
  const takeOff = useCallback(
    async (itemId: string, tag: ItemCardTag) => onChanged(itemId, await untagItem(itemId, tag.id)),
    [onChanged],
  );

  return useMemo(() => ({ takeOff }), [takeOff]);
}
