import { useEffect } from "react";
import { X } from "@phosphor-icons/react";
import type { ItemCard } from "@resonory/shared/schemas/items";
import type { TagChanges } from "./use-tag-changes";

/**
 * The open Item's Tags, each with a × that takes it off with no confirmation (DESIGN.md "Tag chips"): the chip
 * dims until the API confirms, then goes. Tags the AI and the User put on look the same. Give it a `key` of the Item's own: a failure's toast goes with the Item.
 */
export function ItemTags({ item, tagChanges }: { item: ItemCard; tagChanges: TagChanges }) {
  const { clearFailure } = tagChanges;
  useEffect(() => clearFailure, [clearFailure]);

  if (item.tags.length === 0) return null;
  return (
    <ul aria-label="Tags" className="flex flex-wrap gap-2">
      {item.tags.map((tag) => (
        <li
          key={tag.id}
          className={`flex max-w-full rounded-[14px] border border-hairline bg-surface-soft pl-3 text-[12px]/4 font-medium tracking-[0.04em] text-text-secondary transition-opacity duration-150 ease-spring ${
            tagChanges.isComingOff(item.id, tag.id) ? "opacity-50" : ""
          }`}
        >
          <span className="min-w-0 py-[5px] wrap-anywhere">{tag.name}</span>
          <button
            type="button"
            aria-label={`Take off ${tag.name}`}
            title={`Take off ${tag.name}`}
            // Not `disabled`, which would drop the focus it has.
            aria-disabled={tagChanges.isComingOff(item.id, tag.id)}
            onClick={() => void tagChanges.takeOff(item.id, tag)}
            // The unseen ::before makes the press area 36px, up to half of the gap to the next chip.
            className="relative grid size-[26px] shrink-0 cursor-pointer place-items-center rounded-[13px] -outline-offset-2 outline-text-heading [transition:background-color_150ms_var(--ease-spring),color_150ms_var(--ease-spring)] before:absolute before:-inset-[5px] before:content-[''] hover:bg-fill-hover hover:text-text-heading focus-visible:outline-2 focus-visible:outline-solid"
          >
            <X size={14} aria-hidden />
          </button>
        </li>
      ))}
    </ul>
  );
}
