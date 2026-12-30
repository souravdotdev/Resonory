import { useLayoutEffect, useRef } from "react";
import { Button } from "@resonory/ui/button";

/** "1 Item" / "5 Items". */
export function itemCount(count: number): string {
  return `${count} ${count === 1 ? "Item" : "Items"}`;
}

/** The label of the quiet clear control: "Clear search" for a search alone, "Clear" for a search plus a filter, "Show all" for a filter alone. */
export function clearLabel(searching: boolean, filtered: boolean): string {
  if (!searching) return "Show all";
  return filtered ? "Clear" : "Clear search";
}

/**
 * The heading row (DESIGN.md "Library"): "All Items", "Untagged", the Tag's name or `Results for “<query>”`,
 * the result count in Resonory Primary (a polite status, so a change to "0 Items" is announced), "in <filter>" when a
 * search and a filter are both on, and a quiet "Show all" / "Clear search" / "Clear" when anything is on.
 * `trailing` is whatever sits at the row's right (the narrow screens' Tags button).
 *
 * While `pending` (search by meaning may still find some) with none to count yet, the count is left empty:
 * "0 Items" would be announced a moment before Items appear.
 *
 * With no results the row stays, so the count and `trailing` stay on screen, but the title, "in <filter>"
 * and the clear control give way to `NoMatches`, which holds the heading and the one way back.
 */
export function LibraryHeading({
  query,
  filter,
  count,
  pending,
  onClear,
  trailing,
}: {
  query: string;
  filter: string | null;
  count: number;
  pending: boolean;
  onClear: () => void;
  trailing?: React.ReactNode;
}) {
  const searching = query !== "";
  const title = searching ? `Results for “${query}”` : (filter ?? "All Items");
  const hasResults = count > 0;
  return (
    <div className="mb-6 flex flex-wrap items-baseline gap-x-3 gap-y-1">
      {hasResults && (
        <h1
          tabIndex={-1}
          className="text-[20px] leading-[26px] font-[525] text-text-heading outline-none"
        >
          {title}
        </h1>
      )}
      <p role="status" aria-live="polite" className="min-h-5 text-[13px] leading-5 text-text-muted">
        {pending && !hasResults ? "" : itemCount(count)}
      </p>
      {hasResults && searching && filter !== null && (
        <p className="text-[14px] leading-5 text-text-secondary">in {filter}</p>
      )}
      <div className="ml-auto flex items-center gap-2 self-center">
        {hasResults && (searching || filter !== null) && (
          <Button variant="quiet" className="h-8" onClick={onClear}>
            {clearLabel(searching, filter !== null)}
          </Button>
        )}
        {trailing}
      </div>
    </div>
  );
}

/**
 * The centred empty state for a view nothing matches: what didn't match, and the way back ("Clear search"
 * while searching, otherwise "Show all"). While `pending`, search by meaning may still find some, so it only
 * says "Searching…", quietly, where "Nothing here." would be.
 *
 * Focus can be on the `h1` (`focusAfterRemoval`, or an Item view closed with its card hidden). It's one `h1`
 * for both texts, so focus stays when nothing is found. When Items arrive it goes, and `LibraryHeading` draws
 * its own, which takes the focus over.
 */
export function NoMatches({
  query,
  filter,
  pending,
  onClear,
}: {
  query: string;
  filter: string | null;
  pending: boolean;
  onClear: () => void;
}) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    const heading = headingRef.current;
    return () => {
      // Still on the page here, so this tells whether the User has moved focus on.
      if (document.activeElement !== heading) return;
      // Once the new heading is drawn, and unless something else has taken focus by then.
      queueMicrotask(() => {
        if (document.activeElement !== document.body) return;
        document.querySelector<HTMLElement>("h1")?.focus();
      });
    };
  }, []);

  const searching = query !== "";
  const sentence = searching
    ? `No Items match “${query}”${filter === null ? "" : ` in ${filter}`}.`
    : "No Items match this yet.";
  return (
    <section className="m-auto flex w-full max-w-[400px] flex-col items-center gap-3 py-16 text-center">
      <h1
        ref={headingRef}
        tabIndex={-1}
        className={
          pending
            ? "text-[15px] leading-6 text-text-secondary outline-none"
            : "text-[32px] leading-[38px] font-[525] text-text-heading outline-none"
        }
      >
        {pending ? "Searching…" : "Nothing here."}
      </h1>
      {!pending && (
        <>
          <p className="text-[15px] leading-6 text-text-secondary">{sentence}</p>
          <Button variant="quiet" className="mt-3" onClick={onClear}>
            {clearLabel(searching, false)}
          </Button>
        </>
      )}
    </section>
  );
}
