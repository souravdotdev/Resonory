"use client";

import { useEffect, useRef, useState } from "react";
import { MagnifyingGlass, X } from "@phosphor-icons/react";
import { isDialogOpen } from "@/components/use-modal-dialog";

/** Whether a key press happened somewhere the User is typing, where `/` must stay a character. */
function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.matches("input, textarea, select") ||
    target.isContentEditable ||
    target.closest("[contenteditable]:not([contenteditable='false'])") !== null
  );
}

/**
 * The Library's search field (DESIGN.md "Library"): a leading magnifier, "Search your Library", a
 * `type="search"` input with the browser's own clear button hidden. It is a controlled field; the query
 * lives in the page.
 *
 * `/` focuses it from anywhere that isn't a field (a key press with a modifier, or while a dialog is open,
 * is left alone). Escape clears a non-empty query; on an empty field it leaves the field. A × button shows
 * once there is text, and a `/` keycap shows while the field is empty and unfocused.
 */
export function LibrarySearchField({
  query,
  onChange,
}: {
  query: string;
  onChange: (query: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.defaultPrevented || isDialogOpen() || isTypingTarget(event.target)) return;
      event.preventDefault();
      input.current?.focus();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  const hasText = query.length > 0;

  return (
    <div role="search" aria-label="Search" className="mx-auto w-full max-w-[640px]">
      <div className="relative">
        <MagnifyingGlass
          size={20}
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-text-secondary"
        />
        <input
          ref={input}
          type="search"
          aria-label="Search your Library"
          placeholder="Search your Library"
          autoComplete="off"
          spellCheck={false}
          value={query}
          onChange={(event) => onChange(event.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onKeyDown={(event) => {
            if (event.key !== "Escape") return;
            if (hasText) onChange("");
            else event.currentTarget.blur();
          }}
          className="h-10 w-full rounded-[14px] border border-control-border bg-surface-card pr-10 pl-11 text-[15px] leading-6 text-text-heading outline-offset-2 outline-text-heading transition-[background-color] duration-150 ease-[var(--ease-spring)] placeholder:text-text-muted focus:bg-surface-strong focus-visible:outline-2 focus-visible:outline-solid [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden"
        />
        {hasText && (
          <button
            type="button"
            aria-label="Clear search field"
            onClick={() => {
              onChange("");
              input.current?.focus();
            }}
            className="absolute top-1/2 right-2 grid size-7 -translate-y-1/2 cursor-pointer place-items-center rounded-[8px] text-text-secondary outline-offset-2 outline-text-heading transition-colors duration-150 ease-[var(--ease-spring)] hover:bg-fill-hover hover:text-text-heading focus-visible:outline-2 focus-visible:outline-solid"
          >
            <X size={16} aria-hidden />
          </button>
        )}
        {!hasText && !focused && (
          <kbd
            aria-hidden
            className="pointer-events-none absolute top-1/2 right-3 grid h-[22px] min-w-[22px] -translate-y-1/2 place-items-center rounded-[6px] border border-hairline bg-surface-strong px-1.5 text-[13px] leading-5 text-text-secondary"
          >
            /
          </kbd>
        )}
      </div>
    </div>
  );
}
