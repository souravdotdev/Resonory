"use client";

import { useCallback, useEffect, useState } from "react";
import type { ApiKey } from "@resonory/shared/schemas/auth";
import { ApiError, createApiKey, fetchApiKey } from "@/lib/api";
import { tryFailure } from "@/lib/notify";
import { useSession } from "../../session-gate";
import { GuidedSetup } from "./guided-setup";

/** The load's error toast. Each try has its own, so a retry that fails at once still shows (see `tryFailure`). */
const loadFailure = tryFailure("api-key-load-failed");

const createFailure = tryFailure("api-key-create-failed");

type View =
  | { kind: "loading" }
  | { kind: "failed" }
  // `revealedKey` is the full key from a create made on this page, in memory only; it is null on every load.
  | { kind: "loaded"; apiKey: ApiKey | null; revealedKey: string | null };

/**
 * Settings, "API key": whether the User has a key, and if so its start, when it was created and when it was
 * last used (never the key itself: the API keeps only a hash). Fetched in the browser, where the Session
 * cookie lives (ADR 0003). An ended Session goes to the gate, which signs the User out; any other failure is
 * an error toast with a "Try again" action over a page with no key details.
 */
export function ApiKeyPage() {
  const { endSession } = useSession();
  const [view, setView] = useState<View>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);

  const retry = useCallback(() => {
    loadFailure.begin();
    setView({ kind: "loading" });
    setAttempt((count) => count + 1);
  }, []);

  useEffect(() => {
    let stale = false;
    fetchApiKey().then(
      (apiKey) => {
        if (stale) return;
        loadFailure.clear();
        setView({ kind: "loaded", apiKey, revealedKey: null });
      },
      (error: unknown) => {
        if (stale) return;
        if (error instanceof ApiError && error.code === "unauthorized") endSession();
        else setView({ kind: "failed" });
      },
    );
    return () => {
      stale = true;
    };
  }, [endSession, attempt]);

  const failed = view.kind === "failed";
  useEffect(() => {
    if (failed) {
      loadFailure.fail(
        "We couldn't load your API key just now. Check your connection and try again.",
        {
          label: "Try again",
          onClick: retry,
        },
      );
    }
  }, [failed, retry]);

  // The toasts belong to the page: they go when the page does.
  useEffect(
    () => () => {
      loadFailure.clear();
      createFailure.clear();
    },
    [],
  );

  const [creating, setCreating] = useState(false);
  const create = useCallback(() => {
    createFailure.begin();
    setCreating(true);
    createApiKey().then(
      ({ key, ...apiKey }) => {
        setView({ kind: "loaded", apiKey, revealedKey: key });
        setCreating(false);
      },
      (error: unknown) => {
        setCreating(false);
        if (error instanceof ApiError && error.code === "unauthorized") endSession();
        else createFailure.fail("We couldn't create your API key just now. Please try again.");
      },
    );
  }, [endSession]);

  return (
    <div className="mx-auto w-full max-w-[640px] px-4 pt-10 pb-32 sm:px-6">
      <h1 className="text-xl/[26px] font-[525] text-text-heading">API key</h1>
      <p className="mt-2 text-[15px]/6 text-text-body">
        Your API key lets the Resonory extension save Items for you. Three steps connect it.
      </p>

      {view.kind === "loading" && (
        <p role="status" className="mt-6 text-[13px]/5 text-text-secondary">
          Checking for your API key…
        </p>
      )}
      {view.kind === "loaded" && (
        <GuidedSetup
          apiKey={view.apiKey}
          revealedKey={view.revealedKey}
          creating={creating}
          onCreate={create}
          // A revoke also drops any key still revealed, so a revoked key is never left on screen.
          onRevoked={() => setView({ kind: "loaded", apiKey: null, revealedKey: null })}
        />
      )}
    </div>
  );
}
