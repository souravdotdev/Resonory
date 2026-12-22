import { ArrowUpRight } from "@phosphor-icons/react";
import type { ItemCard } from "@resonory/shared/schemas/items";

/** The right of the Item view's bar: what the User can do with the Item. */
export function ViewBarEnd({ item }: { item: ItemCard }) {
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
    </div>
  );
}
