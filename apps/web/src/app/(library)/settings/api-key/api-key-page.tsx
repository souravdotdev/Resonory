"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ApiKey } from "@resonory/shared/schemas/auth";
import { ApiError, createApiKey, fetchApiKey } from "@/lib/api";
import { tryFailure } from "@/lib/notify";
import { endSessionOrFail } from "../../end-session-or-fail";
import { useSession } from "../../session-gate";
import { GuidedSetup } from "./guided-setup";

/** The load's error toast. Each try has its own, so a retry that fails at once still shows (see `tryFailure`). */
const loadFailure = tryFailure("api-key-load-failed");

const createFailure = tryFailure("api-key-create-failed");

type View =
  | { kind: "loading" }
  | { kind: "failed" }
  // `revealedKey` is the full key from a create made on this page, in memory only; it is null on every load.
  // `valueLost` is set when a create's answer never arrived but the key was made: it exists, its value is gone.
  | { kind: "loaded"; apiKey: ApiKey | null; revealedKey: string | null; valueLost: boolean };

/**
 * Settings, "API key": the Guided setup for the User's key. It fetches whether they have one and, if so, its
 * start, when it was created, when it expires and when it was last used (never the key itself: the API keeps only a hash),
 * creates a key on request and shows it once, and hands revoking to `GuidedSetup`. All of it runs in the
 * browser, where the Session cookie lives (ADR 0003). An ended Session goes to the gate, which signs the
 * User out; any other failure of the load is an error toast with a "Try again" action over a page with no
 * key details, and a failed create or revoke is an error toast over the page as it was.
 */
export function ApiKeyPage() {
  const { endSession } = useSession();
  const [view, setView] = useState<View>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [creating, setCreating] = useState(false);
  // Bumped when the page goes or a new load starts, so a create's late answer can't overwrite newer state.
  const epoch = useRef(0);

  const retry = useCallback(() => {
    loadFailure.begin();
    setView({ kind: "loading" });
    setCreating(false);
    setAttempt((count) => count + 1);
  }, []);

  useEffect(() => {
    let stale = false;
    fetchApiKey().then(
      (apiKey) => {
        if (stale) return;
        loadFailure.clear();
        setView({ kind: "loaded", apiKey, revealedKey: null, valueLost: false });
      },
      (error: unknown) => {
        if (stale) return;
        endSessionOrFail(error, endSession, () => setView({ kind: "failed" }));
      },
    );
    return () => {
      stale = true;
      epoch.current += 1;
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

  const loading = view.kind === "loading";
  const create = useCallback(() => {
    // Not over a load in flight: the load's answer would replace this one's.
    if (loading) return;
    const started = epoch.current;
    createFailure.begin();
    setCreating(true);
    createApiKey().then(
      ({ key, ...apiKey }) => {
        if (epoch.current !== started) return;
        setView({ kind: "loaded", apiKey, revealedKey: key, valueLost: false });
        setCreating(false);
      },
      (error: unknown) => {
        if (epoch.current !== started) return;
        endSessionOrFail(
          error,
          () => {
            setCreating(false);
            endSession();
          },
          () => {
            // The API refuses a second key (409): another tab or an earlier create made one. Nothing
            // went wrong with this create, and the key that exists is not a lost one.
            const alreadyHasKey = error instanceof ApiError && error.code === "conflict";
            createFailure.fail(
              alreadyHasKey
                ? "You already have an API key. Revoke it under Manage to create a new one."
                : "We couldn't create your API key just now. Please try again.",
            );
            // The key may have been made although its answer never arrived. Look before offering Create
            // again, or a second key is made and the first can't be seen. A failed look changes nothing.
            fetchApiKey()
              .then(
                (apiKey) => {
                  if (epoch.current !== started || apiKey === null) return;
                  setView({
                    kind: "loaded",
                    apiKey,
                    revealedKey: null,
                    valueLost: !alreadyHasKey,
                  });
                },
                () => {},
              )
              .finally(() => {
                if (epoch.current === started) setCreating(false);
              });
          },
        );
      },
    );
  }, [endSession, loading]);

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
          valueLost={view.valueLost}
          creating={creating || loading}
          onCreate={create}
          // A revoke also drops any key still revealed, so a revoked key is never left on screen.
          onRevoked={() =>
            setView({ kind: "loaded", apiKey: null, revealedKey: null, valueLost: false })
          }
        />
      )}
    </div>
  );
}
