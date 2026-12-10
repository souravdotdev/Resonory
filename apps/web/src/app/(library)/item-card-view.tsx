import { ArrowUpRight } from "@phosphor-icons/react";
import type { ItemCard } from "@resonory/shared/schemas/items";
import { itemTypeLabel } from "@/lib/item-type-label";
import { cardMeta } from "./item-card-meta";
import { ItemMenu } from "./item-menu";

const MAX_TAGS = 3;

/** The source's domain, without a leading `www.`; the whole address if it can't be read. */
export function sourceDomain(sourceUrl: string): string {
  try {
    return new URL(sourceUrl).hostname.replace(/^www\./, "");
  } catch {
    return sourceUrl;
  }
}

/**
 * An Item as a card (DESIGN.md "Item card"): a plain surface, with the Thumbnail edge to edge when there is
 * one and nothing in its place when there isn't. Thumbnails are short-lived signed links to private storage
 * (Items ADR 0008), so it is a plain lazy `img`, not `next/image`.
 */
export function ItemCardView({
  item,
  rise,
  onDeleted,
}: {
  item: ItemCard;
  rise?: number;
  onDeleted: (itemId: string) => void;
}) {
  const type = itemTypeLabel(item.type);
  const extra = item.tags.length - MAX_TAGS;
  const meta = cardMeta(item);

  return (
    <article
      className={`overflow-hidden rounded-[12px] border border-hairline bg-surface-card text-text-heading ${rise === undefined ? "" : "lg-rise"}`}
      style={rise === undefined ? undefined : ({ "--i": rise } as React.CSSProperties)}
    >
      {item.thumbnailUrl && (
        // eslint-disable-next-line @next/next/no-img-element -- signed, short-lived private link (ADR 0008)
        <img
          src={item.thumbnailUrl}
          alt=""
          loading="lazy"
          className="block aspect-video w-full object-cover"
        />
      )}
      <div className="flex flex-col gap-2 p-3">
        <div className="flex min-w-0 items-center gap-2">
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
          <span className="ml-auto shrink-0">
            <ItemMenu itemId={item.id} title={item.title ?? item.sourceUrl} onDeleted={onDeleted} />
          </span>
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
        <p className={`text-[12px] leading-4 text-text-muted ${meta.processing ? "lg-pulse" : ""}`}>
          {meta.text}
        </p>
      </div>
    </article>
  );
}
