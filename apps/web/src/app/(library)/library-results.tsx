import { Button } from "@resonory/ui/button";

/** "1 Item" / "5 Items". */
export function itemCount(count: number): string {
  return `${count} ${count === 1 ? "Item" : "Items"}`;
}

/**
 * The heading row while the Library is searched (DESIGN.md "Library"): `Results for “<query>”`, the result
 * count in mono (announced politely as it changes) and a quiet "Clear search".
 */
export function ResultsHeading({
  query,
  count,
  onClear,
}: {
  query: string;
  count: number;
  onClear: () => void;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-baseline gap-x-3 gap-y-1">
      <h1 className="text-[20px] leading-[26px] font-[525] text-text-heading">
        Results for “{query}”
      </h1>
      <p
        role="status"
        aria-live="polite"
        className="font-mono text-[13px] leading-5 text-text-muted"
      >
        {itemCount(count)}
      </p>
      <Button variant="quiet" className="ml-auto h-8" onClick={onClear}>
        Clear search
      </Button>
    </div>
  );
}

/** The centred empty state for a search nothing matches: what didn't match, and the way back. */
export function NoMatches({ query, onClear }: { query: string; onClear: () => void }) {
  return (
    <section className="m-auto flex w-full max-w-[400px] flex-col items-center gap-3 py-16 text-center">
      <h1 className="text-[32px] leading-[38px] font-[525] text-text-heading">Nothing here.</h1>
      <p className="text-[15px] leading-6 text-text-secondary">No Items match “{query}”.</p>
      <Button variant="quiet" className="mt-3" onClick={onClear}>
        Clear search
      </Button>
    </section>
  );
}
