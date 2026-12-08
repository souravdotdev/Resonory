"use client";

import { MagnifyingGlass } from "@phosphor-icons/react";

/**
 * The Library's search field (DESIGN.md "Library"): a leading magnifier, "Search your Library", a
 * `type="search"` input with the browser's own clear button hidden. It is a controlled field; the query
 * lives in the page.
 */
export function LibrarySearchField({
  query,
  onChange,
}: {
  query: string;
  onChange: (query: string) => void;
}) {
  return (
    <div role="search" aria-label="Search" className="mx-auto w-full max-w-[640px]">
      <div className="relative">
        <MagnifyingGlass
          size={20}
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-text-secondary"
        />
        <input
          type="search"
          aria-label="Search your Library"
          placeholder="Search your Library"
          autoComplete="off"
          spellCheck={false}
          value={query}
          onChange={(event) => onChange(event.target.value)}
          className="h-10 w-full rounded-[14px] border border-control-border bg-surface-card pr-10 pl-11 text-[15px] leading-6 text-text-heading outline-offset-2 outline-text-heading transition-[background-color] duration-150 ease-[var(--ease-spring)] placeholder:text-text-muted focus:bg-surface-strong focus-visible:outline-2 focus-visible:outline-solid [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden"
        />
      </div>
    </div>
  );
}
