import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Plus, X } from "@phosphor-icons/react";
import type { ItemCard, ItemCardTag } from "@resonory/shared/schemas/items";
import { asTagName } from "../library-tags";
import { TagField } from "./tag-field";
import type { TagChanges } from "./use-tag-changes";

/**
 * The open Item's Tags, each with a × that takes it off with no confirmation (DESIGN.md "Tag chips"): the chip
 * dims until the API confirms, then goes. Tags the AI and the User put on look the same. After the last one,
 * "Add Tag" turns into the field that adds more (`TagField`). Give it a `key` of the Item's own: failure
 * toasts and half-typed text go with the Item.
 */
export function ItemTags({
  item,
  tagChanges,
  onFieldOpenChange,
}: {
  item: ItemCard;
  tagChanges: TagChanges;
  /** The field has opened, or closed, also by going with its Item. Keep it the same function. */
  onFieldOpenChange: (open: boolean) => void;
}) {
  const { clearFailures } = tagChanges;
  useEffect(() => clearFailures, [clearFailures]);

  const [announcement, setAnnouncement] = useState("");
  const list = useRef<HTMLUListElement>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const [adding, setAdding] = useState(false);
  const tagsBefore = useRef(item.tags);

  useLayoutEffect(() => {
    if (!adding) return;
    onFieldOpenChange(true);
    return () => onFieldOpenChange(false);
  }, [adding, onFieldOpenChange]);

  // A × that goes with its Tag would drop focus to the page: the next chip's takes it, or "Add Tag" when
  // there is none. Focus the User has moved elsewhere meanwhile stays there.
  useLayoutEffect(() => {
    const before = tagsBefore.current;
    tagsBefore.current = item.tags;
    const at = before.findIndex(({ id }) => !item.tags.some((tag) => tag.id === id));
    if (at === -1 || document.activeElement !== document.body) return;
    const after = new Set(before.slice(at + 1).map(({ id }) => id));
    const next = item.tags.findIndex(({ id }) => after.has(id));
    const cross = list.current?.querySelectorAll("button")[next];
    (cross ?? addButton.current)?.focus({ preventScroll: true });
  }, [item.tags]);

  async function takeOff(tag: ItemCardTag) {
    if (await tagChanges.takeOff(item.id, tag)) setAnnouncement(`${tag.name} taken off`);
  }

  async function add(name: string) {
    const added = await tagChanges.add(item.id, name);
    if (added) setAnnouncement(`${asTagName(name)} added`);
    return added;
  }

  function closeField() {
    flushSync(() => setAdding(false));
    addButton.current?.focus({ preventScroll: true });
  }

  return (
    <>
      {/* Always here, so a screen reader is already watching it when the first Tag goes. */}
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
      <div className="flex flex-wrap gap-2">
        {item.tags.length > 0 && (
          <ul ref={list} aria-label="Tags" className="contents">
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
                  onClick={() => void takeOff(tag)}
                  // The unseen ::before makes the press area 36px, up to half of the gap to the next chip.
                  className="relative grid size-[26px] shrink-0 cursor-pointer place-items-center rounded-[13px] -outline-offset-2 outline-text-heading [transition:background-color_150ms_var(--ease-spring),color_150ms_var(--ease-spring)] before:absolute before:-inset-[5px] before:content-[''] hover:bg-fill-hover hover:text-text-heading focus-visible:outline-2 focus-visible:outline-solid"
                >
                  <X size={14} aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
        {adding ? (
          <TagField
            item={item}
            onAdd={add}
            isGoingOn={(name) => tagChanges.isGoingOn(item.id, name)}
            onClose={closeField}
            onLeave={() => setAdding(false)}
          />
        ) : (
          <button
            ref={addButton}
            type="button"
            onClick={() => setAdding(true)}
            // The chips' height, with the same 36px press area as their ×.
            className="relative flex h-7 shrink-0 cursor-pointer items-center gap-1 rounded-[14px] border border-control-border pr-3 pl-2 text-[12px]/4 font-medium tracking-[0.04em] text-text-secondary outline-offset-2 outline-text-heading [transition:background-color_150ms_var(--ease-spring),color_150ms_var(--ease-spring)] before:absolute before:-inset-[5px] before:content-[''] hover:bg-fill-hover hover:text-text-heading focus-visible:outline-2 focus-visible:outline-solid"
          >
            <Plus size={14} aria-hidden />
            Add Tag
          </button>
        )}
      </div>
    </>
  );
}
