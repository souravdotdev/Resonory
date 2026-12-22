import { useEffect } from "react";
import { flushSync } from "react-dom";
import { ArrowUpRight, Trash } from "@phosphor-icons/react";
import type { ItemCard } from "@resonory/shared/schemas/items";
import { useItemDeletion } from "../use-item-deletion";
import { closeDeletedItem } from "./open-item";

/** The right of the Item view's bar: what the User can do with the Item. */
export function ViewBarEnd({
  item,
  onDeleted,
}: {
  item: ItemCard;
  /** Called once the Item is deleted and the view has closed, so the Library can drop its card and move focus on. */
  onDeleted: (itemId: string) => void;
}) {
  const { askToDelete, confirmation, clearFailure } = useItemDeletion({
    itemId: item.id,
    onDeleted(itemId) {
      // At once (not batched), so the view has given focus back to the card before the card goes, and the
      // Library never sees an address for an Item it no longer has.
      flushSync(() => closeDeletedItem(itemId));
      onDeleted(itemId);
    },
  });
  // A failure's toast goes with the view, or with the Item when the view moves to another.
  useEffect(() => clearFailure, [clearFailure]);

  return (
    <div className="flex items-center gap-2">
      <a
        href={item.sourceUrl}
        target="_blank"
        rel="noopener noreferrer"
        title={item.sourceUrl}
        className="flex h-9 items-center gap-2 rounded-[10px] px-3 text-sm/5 font-[550] whitespace-nowrap text-text-body outline-offset-0 outline-text-heading transition-colors duration-150 ease-spring hover:bg-fill-hover hover:text-text-heading focus-visible:outline-2 focus-visible:outline-solid"
      >
        Open source
        <ArrowUpRight size={20} aria-hidden />
      </a>
      <button
        type="button"
        aria-label="Delete"
        title="Delete"
        onClick={(event) => askToDelete(event.currentTarget)}
        className="-mr-2 grid size-9 shrink-0 cursor-pointer place-items-center rounded-[10px] text-text-secondary outline-offset-0 outline-text-heading transition-colors duration-150 ease-spring hover:bg-fill-hover hover:text-text-heading focus-visible:outline-2 focus-visible:outline-solid"
      >
        <Trash size={20} aria-hidden />
      </button>
      {confirmation}
    </div>
  );
}
