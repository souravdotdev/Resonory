import { createHash, timingSafeEqual } from "node:crypto";
import type { ErrorCode, ErrorResponse } from "@resonory/shared/schemas/common";
import { logger, logSafeError } from "@/logger";

const NO_STORE = { "cache-control": "no-store" };

function errorResponse(status: number, code: ErrorCode, message: string) {
  const body: ErrorResponse = { error: { code, message } };
  return Response.json(body, { status, headers: NO_STORE });
}

/** Compares digests, so neither the time taken nor the length gives the secret away. */
function matches(given: string, expected: string): boolean {
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(given), digest(expected));
}

export interface KeepAliveDependencies {
  /** The secret callers must send. Unset, every call is refused. */
  getSecret: () => string | undefined;
  /** Runs a small read; rejects when the database can't answer. */
  queryDatabase: () => Promise<void>;
}

/**
 * Queries the database so Supabase's free tier doesn't pause it as idle, and
 * answers 500 when the query fails so the daily workflow that calls it does too.
 */
export function createKeepAliveHandler({ getSecret, queryDatabase }: KeepAliveDependencies) {
  return async function handleKeepAlive(request: Request): Promise<Response> {
    try {
      const secret = getSecret();
      if (!secret || !matches(request.headers.get("authorization") ?? "", `Bearer ${secret}`)) {
        return errorResponse(401, "unauthorized", "Not authorized");
      }

      await queryDatabase();
    } catch (error) {
      logSafeError(logger, error, "Keep-alive could not query the database");
      return errorResponse(500, "internal", "The database did not answer");
    }
    return Response.json({ ok: true }, { headers: NO_STORE });
  };
}
