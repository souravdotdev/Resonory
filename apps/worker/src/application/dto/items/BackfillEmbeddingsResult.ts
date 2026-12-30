/** How many Items a backfill queued, and how many already had an unfinished Embed Item job. */
interface BackfillCounts {
  queued: number;
  alreadyQueued: number;
}

/**
 * Finished: every Item was looked at; stopped: the database or the queue failed,
 * with the counts up to then and the error for the caller to log, since the use
 * case itself never logs; or unconfigured: no provider is set up, so nothing was
 * read or queued.
 */
export type BackfillEmbeddingsResult =
  | ({ outcome: "finished" } & BackfillCounts)
  | ({ outcome: "stopped"; error: unknown } & BackfillCounts)
  | { outcome: "unconfigured" };
