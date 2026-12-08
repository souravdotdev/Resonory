"use client";

import { useEffect, useState } from "react";
import { MagnifyingGlass } from "@phosphor-icons/react";
import { ALL_ITEMS, findTags, sameFilter, type RailModel, type TagFilter } from "./library-tags";

const ROW =
  "flex h-9 w-full cursor-pointer items-center gap-3 rounded-[10px] px-3 text-left text-[14px] leading-5 text-text-secondary outline-offset-2 outline-text-heading transition-colors duration-150 ease-[var(--ease-spring)] hover:bg-fill-hover hover:text-text-heading focus-visible:outline-2 focus-visible:outline-solid aria-[current=true]:bg-surface-strong aria-[current=true]:font-[550] aria-[current=true]:text-text-heading";

function FilterRow({
  label,
  count,
  filter,
  current,
  onPick,
}: {
  label: string;
  count: number;
  filter: TagFilter;
  current: TagFilter;
  onPick: (filter: TagFilter) => void;
}) {
  const selected = sameFilter(filter, current);
  return (
    <li>
      <button
        type="button"
        aria-current={selected ? "true" : undefined}
        onClick={() => onPick(filter)}
        className={ROW}
      >
        <span className="min-w-0 flex-1 truncate">{label}</span>
        <span className="font-mono text-[12px] text-text-muted">{count}</span>
      </button>
    </li>
  );
}

export interface TagListProps extends RailModel {
  onPick: (filter: TagFilter) => void;
}

/**
 * What the Tag rail and the narrow-screen Tags panel both hold (DESIGN.md "Library"): a "Find a Tag" field,
 * "All Items" and "Untagged", a "Tags" label and the Tag rows. The counts are of the Items the search leaves
 * (the caller works them out), so each says how many Items a click would show.
 */
export function TagList({ total, untagged, tags, filter, onPick }: TagListProps) {
  const [typed, setTyped] = useState("");
  const shown = findTags(tags, typed);

  return (
    <div className="flex flex-col gap-3">
      <div className="relative">
        <MagnifyingGlass
          size={16}
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-text-secondary"
        />
        <input
          type="text"
          aria-label="Find a Tag"
          placeholder="Find a Tag"
          autoComplete="off"
          spellCheck={false}
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
          className="h-9 w-full rounded-[10px] border border-control-border bg-surface-card pr-3 pl-9 text-[14px] leading-5 text-text-heading outline-offset-2 outline-text-heading transition-[background-color] duration-150 ease-[var(--ease-spring)] placeholder:text-text-muted focus:bg-surface-strong focus-visible:outline-2 focus-visible:outline-solid"
        />
      </div>
      <ul className="flex flex-col gap-0.5">
        <FilterRow
          label="All Items"
          count={total}
          filter={ALL_ITEMS}
          current={filter}
          onPick={onPick}
        />
        <FilterRow
          label="Untagged"
          count={untagged}
          filter={{ kind: "untagged" }}
          current={filter}
          onPick={onPick}
        />
      </ul>
      <p className="px-3 text-[12px] leading-4 font-medium tracking-[0.04em] text-text-muted uppercase">
        Tags
      </p>
      {shown.length > 0 ? (
        <ul className="flex flex-col gap-0.5">
          {shown.map((tag) => (
            <FilterRow
              key={tag.name}
              label={tag.name}
              count={tag.count}
              filter={{ kind: "tag", name: tag.name }}
              current={filter}
              onPick={onPick}
            />
          ))}
        </ul>
      ) : (
        typed.trim() !== "" && (
          <p className="px-3 text-[14px] leading-5 text-text-muted">
            No Tag matches “{typed.trim()}”.
          </p>
        )
      )}
    </div>
  );
}

/** The width from which the rail replaces the Tags button and panel (Tailwind's `lg`). */
const RAIL_QUERY = "(min-width: 1024px)";

/**
 * Whether the narrow screens' Tags panel is open. It closes when the screen goes wide, so it doesn't
 * come back open on shrinking again. Where there is no `matchMedia` (jsdom) it just stays as set.
 */
export function useTagsPanel(): [boolean, (open: boolean) => void] {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const wide = window.matchMedia(RAIL_QUERY);
    const closeWhenWide = () => {
      if (wide.matches) setOpen(false);
    };
    wide.addEventListener("change", closeWhenWide);
    return () => wide.removeEventListener("change", closeWhenWide);
  }, []);
  return [open, setOpen];
}

/** Below 1024px, the "Tags" pill at the right of the heading row that opens the rail's list as a panel. */
export function TagsButton({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      aria-expanded={open}
      onClick={onToggle}
      className="inline-flex h-8 cursor-pointer items-center rounded-full border border-control-border px-3.5 text-[14px] leading-5 text-text-heading outline-offset-2 outline-text-heading transition-colors duration-150 ease-[var(--ease-spring)] hover:bg-fill-hover focus-visible:outline-2 focus-visible:outline-solid aria-expanded:bg-surface-strong lg:hidden"
    >
      Tags
    </button>
  );
}

/** The same list as the rail in a 14px-radius Raised panel above the grid; the caller closes it when a row is picked. */
export function TagsPanel(props: TagListProps) {
  return (
    <div
      role="group"
      aria-label="Tags"
      className="mb-6 max-h-[60vh] overflow-y-auto rounded-[14px] bg-surface-strong p-3 lg:hidden"
    >
      <TagList {...props} />
    </div>
  );
}

/** The rail from 1024px: 240px, sticky under the 108px header, the rest of the viewport tall, with its own scroll. */
export function TagRail(props: TagListProps) {
  return (
    <aside
      aria-label="Tags"
      className="sticky top-[108px] hidden h-[calc(100vh-108px)] w-[240px] shrink-0 overflow-y-auto py-8 pr-2 lg:block"
    >
      <TagList {...props} />
    </aside>
  );
}
