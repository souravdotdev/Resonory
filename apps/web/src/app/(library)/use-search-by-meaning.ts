import { useEffect, useState } from "react";
import { MAX_SEARCH_QUERY_LENGTH } from "@resonory/shared/schemas/items";
import { searchItems } from "@/lib/api";
import { endSessionOrFail } from "./end-session-or-fail";
import { useSession } from "./session-gate";

/** How long after the last change to the query the server is asked. */
const PAUSE_MS = 300;

/** The shortest query with enough in it to have a meaning. */
const MIN_QUERY_LENGTH = 3;

const NOTHING_FOUND: string[] = [];

/**
 * What to ask the server for a typed query, or null for one too short to ask about. Extra spaces go, so
 * typing one asks nothing new. A query longer than the API takes is asked about by its start, which says
 * what it's about.
 */
function searchFor(query: string): string | null {
  const text = query
    .trim()
    .replace(/\s+/g, " ")
    .slice(0, MAX_SEARCH_QUERY_LENGTH)
    // The cut can leave a space, or half an emoji.
    .replace(/[\uD800-\uDBFF]$/, "")
    .trimEnd();
  return text.length < MIN_QUERY_LENGTH ? null : text;
}

/**
 * Search by meaning (Items glossary) for what is typed: the ids of the Items found, closest first, and
 * whether an answer is still to come. The server is asked once the User pauses. The ids are always for the
 * query as it is now: a change cancels the request and drops the last answer. A failure finds nothing and
 * says nothing, as the word matches are still there; an ended Session goes to sign-in.
 */
export function useSearchByMeaning(query: string): { itemIds: string[]; pending: boolean } {
  const { endSession } = useSession();
  const search = searchFor(query);
  const [answer, setAnswer] = useState<{ search: string; itemIds: string[] } | null>(null);

  useEffect(() => {
    if (search === null) return;
    const request = new AbortController();
    const settle = (itemIds: string[]) => setAnswer({ search, itemIds });
    const timer = window.setTimeout(() => {
      searchItems(search, request.signal).then(
        ({ itemIds }) => {
          if (!request.signal.aborted) settle(itemIds);
        },
        (error: unknown) => {
          if (request.signal.aborted) return;
          endSessionOrFail(error, endSession, () => settle(NOTHING_FOUND));
        },
      );
    }, PAUSE_MS);
    return () => {
      window.clearTimeout(timer);
      request.abort();
      // Typing this query again asks again, rather than showing an answer that may be old.
      setAnswer(null);
    };
  }, [search, endSession]);

  // Compared here too: the first draw after a change still has the last query's answer.
  const current = answer !== null && answer.search === search ? answer : null;
  return {
    itemIds: current?.itemIds ?? NOTHING_FOUND,
    pending: search !== null && current === null,
  };
}
