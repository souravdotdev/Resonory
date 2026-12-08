import { Button } from "@resonory/ui/button";

/** "1 Item" / "5 Items". */
export function itemCount(count: number): string {
  return `${count} ${count === 1 ? "Item" : "Items"}`;
}

/**
 * The heading row (DESIGN.md "Library"): "All Items", "Untagged", the Tag's name or `Results for “<query>”`,
 * the result count in mono (announced politely as it changes), "in <filter>" when a search and a filter are
 * both on, and a quiet "Show all" / "Clear search" / "Clear" when anything is on. `trailing` is whatever
 * sits at the row's right (the narrow screens' Tags button).
 */
export function LibraryHeading({
  query,
  filter,
  count,
  onClear,
  trailing,
}: {
  query: string;
  filter: string | null;
  count: number;
  onClear: () => void;
  trailing?: React.ReactNode;
}) {
  const searching = query !== "";
  const title = searching ? `Results for “${query}”` : (filter ?? "All Items");
  const clear = searching ? (filter === null ? "Clear search" : "Clear") : "Show all";
  return (
    <div className="mb-6 flex flex-wrap items-baseline gap-x-3 gap-y-1">
      <h1 className="text-[20px] leading-[26px] font-[525] text-text-heading">{title}</h1>
      <p
        role="status"
        aria-live="polite"
        className="font-mono text-[13px] leading-5 text-text-muted"
      >
        {itemCount(count)}
      </p>
      {searching && filter !== null && (
        <p className="text-[14px] leading-5 text-text-secondary">in {filter}</p>
      )}
      <div className="ml-auto flex items-center gap-2 self-center">
        {(searching || filter !== null) && (
          <Button variant="quiet" className="h-8" onClick={onClear}>
            {clear}
          </Button>
        )}
        {trailing}
      </div>
    </div>
  );
}

/**
 * The centred empty state for a view nothing matches: what didn't match, and the way back ("Clear search"
 * while searching, otherwise "Show all").
 */
export function NoMatches({
  query,
  filter,
  onClear,
}: {
  query: string;
  filter: string | null;
  onClear: () => void;
}) {
  const searching = query !== "";
  const sentence = searching
    ? `No Items match “${query}”${filter === null ? "" : ` in ${filter}`}.`
    : "No Items match this yet.";
  return (
    <section className="m-auto flex w-full max-w-[400px] flex-col items-center gap-3 py-16 text-center">
      <h1 className="text-[32px] leading-[38px] font-[525] text-text-heading">Nothing here.</h1>
      <p className="text-[15px] leading-6 text-text-secondary">{sentence}</p>
      <Button variant="quiet" className="mt-3" onClick={onClear}>
        {searching ? "Clear search" : "Show all"}
      </Button>
    </section>
  );
}
