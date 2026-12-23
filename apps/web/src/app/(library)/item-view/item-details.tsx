import type { ItemCard } from "@resonory/shared/schemas/items";
import { itemTypeLabel } from "@/lib/item-type-label";
import { cardMeta, savedOn, sourceDomain } from "../item-card-meta";

/** What the Item's card holds, in full: nothing is clamped or left out, and a missing part leaves no gap. */
export function ItemDetails({ item, titleId }: { item: ItemCard; titleId: string }) {
  const type = itemTypeLabel(item.type);

  return (
    <>
      <header className="flex flex-col gap-3">
        <p className="flex items-center gap-2 text-[13px]/5 text-text-secondary">
          {type && (
            <span className="shrink-0 rounded-[6px] bg-surface-strong px-1.5 py-0.5 text-[12px]/4 font-medium tracking-[0.04em] uppercase">
              {type}
            </span>
          )}
          <span className="min-w-0 truncate" title={item.sourceUrl}>
            {sourceDomain(item.sourceUrl)}
          </span>
          <span aria-hidden>·</span>
          <time dateTime={item.createdAt} className="shrink-0">
            {savedOn(item.createdAt)}
          </time>
        </p>
        <h2 id={titleId} className="text-xl/[26px] font-[525] wrap-anywhere text-text-heading">
          {item.title || item.sourceUrl}
        </h2>
        {item.status !== "ready" && (
          <p
            className={`text-[13px]/5 wrap-anywhere text-text-secondary ${item.status === "processing" ? "lg-pulse" : ""}`}
          >
            {cardMeta(item).text}
          </p>
        )}
      </header>
      {item.description && (
        <p className="text-[15px]/6 wrap-anywhere whitespace-pre-line text-text-body">
          {item.description}
        </p>
      )}
      {item.tags.length > 0 && (
        <ul aria-label="Tags" className="flex flex-wrap gap-2">
          {item.tags.map((tag) => (
            <li
              key={tag.id}
              className="max-w-full rounded-[14px] border border-hairline bg-surface-soft px-3 py-[5px] text-[12px]/4 font-medium tracking-[0.04em] wrap-anywhere text-text-secondary"
            >
              {tag.name}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
