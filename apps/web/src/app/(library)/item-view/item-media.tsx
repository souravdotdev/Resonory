import { useState } from "react";
import type { ItemCard } from "@resonory/shared/schemas/items";

/**
 * The Item view's media area: the whole Thumbnail in a 16:9 frame, edge to edge. Nothing at all without one,
 * or when it won't load (its signed link may have run out since the Library loaded).
 */
export function ItemMedia({ item }: { item: ItemCard }) {
  const [brokenUrl, setBrokenUrl] = useState<string | null>(null);

  if (!item.thumbnailUrl || item.thumbnailUrl === brokenUrl) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- signed, short-lived private link (ADR 0008)
    <img
      src={item.thumbnailUrl}
      alt=""
      onError={() => setBrokenUrl(item.thumbnailUrl)}
      className="block aspect-video w-full bg-canvas object-contain"
    />
  );
}
