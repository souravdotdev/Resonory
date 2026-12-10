import type { ReactNode } from "react";
import { ArrowUpRight } from "@phosphor-icons/react";
import type { ItemCard } from "@resonory/shared/schemas/items";
import { itemTypeLabel } from "@/lib/item-type-label";
import { cardMeta } from "../../item-card-meta";
import { sourceDomain } from "../../item-card-view";

const MAX_TAGS = 3;

export interface CardSlots {
  /** Floats over the card's top-right corner (on the Thumbnail when there is one). */
  corner?: ReactNode;
  /** The end of the header row, beside the source domain. */
  headerEnd?: ReactNode;
  /** The end of the meta line. */
  footerEnd?: ReactNode;
}

/**
 * The Item card as the Library draws it (ItemCardView), with three slots where a delete control could live.
 * A copy on purpose: production's card stays untouched while the placement is being chosen.
 */
export function ProtoCard({ item, corner, headerEnd, footerEnd }: { item: ItemCard } & CardSlots) {
  const type = itemTypeLabel(item.type);
  const extra = item.tags.length - MAX_TAGS;
  const meta = cardMeta(item);

  return (
    <article className="proto-rise relative mb-4 break-inside-avoid overflow-hidden rounded-[12px] border border-hairline bg-surface-card text-text-heading">
      {item.thumbnailUrl && (
        // eslint-disable-next-line @next/next/no-img-element -- a prototype's inline data URI
        <img src={item.thumbnailUrl} alt="" className="block aspect-video w-full object-cover" />
      )}
      {corner}
      <div className="flex flex-col gap-2 p-3">
        <div className="flex min-h-5 min-w-0 items-center gap-2">
          {type && (
            <span className="shrink-0 text-[12px] leading-4 font-medium tracking-[0.04em] text-text-secondary uppercase">
              {type}
            </span>
          )}
          <a
            href={item.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            title={item.sourceUrl}
            className="flex min-w-0 items-center gap-1 rounded-[4px] text-[13px] leading-5 font-medium text-text-heading underline decoration-text-muted underline-offset-4 outline-offset-2 outline-text-heading hover:decoration-text-heading focus-visible:outline-2 focus-visible:outline-solid"
          >
            <span className="truncate">{sourceDomain(item.sourceUrl)}</span>
            <ArrowUpRight size={14} aria-hidden className="shrink-0" />
          </a>
          {headerEnd && <span className="ml-auto shrink-0">{headerEnd}</span>}
        </div>
        {item.title ? (
          <h2 className="line-clamp-3 text-[14px] wrap-anywhere leading-5 font-[550] tracking-[-0.015em]">
            {item.title}
          </h2>
        ) : (
          <h2 className="truncate text-[12px] leading-4 text-text-secondary">{item.sourceUrl}</h2>
        )}
        {item.description && (
          <p className="line-clamp-2 text-[13px] wrap-anywhere leading-5 text-text-secondary">
            {item.description}
          </p>
        )}
        {item.tags.length > 0 && (
          <ul className="flex flex-wrap gap-1.5">
            {item.tags.slice(0, MAX_TAGS).map((tag) => (
              <li
                key={tag.id}
                className="max-w-full truncate rounded-[6px] bg-fill-hover px-1.5 text-[12px] leading-5 font-medium tracking-[0.04em] text-text-secondary"
              >
                {tag.name}
              </li>
            ))}
            {extra > 0 && (
              <li className="px-1 text-[12px] leading-5 font-medium text-text-muted">+{extra}</li>
            )}
          </ul>
        )}
        <div className="flex min-h-5 items-center justify-between gap-2">
          <p
            className={`text-[12px] leading-4 text-text-muted ${meta.processing ? "animate-pulse" : ""}`}
          >
            {meta.text}
          </p>
          {footerEnd && <span className="shrink-0">{footerEnd}</span>}
        </div>
      </div>
    </article>
  );
}
