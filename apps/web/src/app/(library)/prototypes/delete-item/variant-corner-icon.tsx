"use client";

import { Trash } from "@phosphor-icons/react";
import { FakeLibrary } from "./fake-library";

/**
 * Corner icon. Axis: a persistent icon, always on the card. A dark glass disc on the top-right corner,
 * readable over a Thumbnail and over the plain card alike. One press to the dialog, nothing to open first.
 * Cards without a Thumbnail reserve room in the header row so the disc never covers the source domain.
 */
export function CornerIconVariant() {
  return (
    <FakeLibrary
      slots={({ item, ask }) => ({
        headerEnd: item.thumbnailUrl ? undefined : <span aria-hidden className="block w-8" />,
        corner: (
          <button
            type="button"
            aria-label={`Delete ${item.title ?? item.sourceUrl}`}
            onClick={(event) => ask(event.currentTarget)}
            // 40px to press, the 32px disc inside it, so the target is large and the mark stays small.
            className="group absolute top-1.5 right-1.5 z-10 grid size-10 cursor-pointer place-items-center rounded-full outline-offset-0 outline-text-heading focus-visible:outline-2 focus-visible:outline-solid"
          >
            <span className="grid size-8 place-items-center rounded-full bg-black/60 text-text-heading backdrop-blur-sm transition-[background-color,color,transform] duration-150 ease-spring group-hover:bg-black/80 group-hover:text-danger group-active:scale-95">
              <Trash size={16} aria-hidden />
            </span>
          </button>
        ),
      })}
    />
  );
}
