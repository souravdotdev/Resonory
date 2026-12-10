"use client";

import { Trash } from "@phosphor-icons/react";
import { FakeLibrary } from "./fake-library";

/**
 * Footer action. Axis: prominence. A labelled, quiet "Delete" button sharing the meta line with the saved
 * date: the word is on the card, so nothing has to be learned or discovered. It is Secondary text until
 * hovered or focused, when it turns Red; the dialog does the warning.
 */
export function FooterActionVariant() {
  return (
    <FakeLibrary
      slots={({ item, ask }) => ({
        footerEnd: (
          <button
            type="button"
            aria-label={`Delete ${item.title ?? item.sourceUrl}`}
            onClick={(event) => ask(event.currentTarget)}
            // 40px tall to press, pulled into the 20px meta line so the card does not grow.
            className="-mx-2.5 -my-2.5 flex h-10 cursor-pointer items-center gap-1.5 rounded-[10px] px-2.5 text-[13px] leading-5 font-medium text-text-secondary outline-offset-0 outline-text-heading transition-[background-color,color,transform] duration-150 ease-spring hover:bg-fill-hover hover:text-danger focus-visible:outline-2 focus-visible:outline-solid active:scale-97"
          >
            <Trash size={14} aria-hidden />
            Delete
          </button>
        ),
      })}
    />
  );
}
