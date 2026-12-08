"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { MeResponse } from "@resonory/shared/schemas/auth";
import { fetchCurrentUser } from "@/lib/api";
import { tryFailure } from "@/lib/notify";
import { signInHref } from "@/lib/return-path";
import { SessionChecking } from "@/components/session-checking";
import { AppTopBar } from "./app-top-bar";
import { HeaderRowProvider } from "./header-row";

type Check = { phase: "checking" } | { phase: "failed" } | { phase: "signed-in"; user: MeResponse };

interface SessionValue {
  user: MeResponse;
  /** The API said the Session has ended (an `unauthorized` answer mid-use): go to sign-in and come back here. */
  endSession: () => void;
}

const SessionContext = createContext<SessionValue | null>(null);

/** The signed-in User and the way to react to a Session that has ended. Only available under `SessionGate`. */
export function useSession(): SessionValue {
  const value = useContext(SessionContext);
  if (!value) throw new Error("useSession must be used inside SessionGate");
  return value;
}

/** The gate's error toast. Each check has its own, so a retry that fails at once still shows (see `tryFailure`). */
const checkFailure = tryFailure("session-check-failed");

function currentPath(): string {
  return window.location.pathname + window.location.search + window.location.hash;
}

/**
 * Guards the signed-in pages. It asks the API who is signed in before showing anything: a loading state
 * while that is pending (so neither the pages nor sign-in flash), sign-in (and back, via `?next=`) when
 * the API says there is no Session, and the signed-in shell around the page when there is one. Any other
 * failure is an error toast with a "Try again" action and an empty page area; it is never taken for being
 * signed out.
 */
export function SessionGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [check, setCheck] = useState<Check>({ phase: "checking" });
  const [attempt, setAttempt] = useState(0);

  const retry = useCallback(() => {
    checkFailure.begin();
    setCheck({ phase: "checking" });
    setAttempt((n) => n + 1);
  }, []);

  useEffect(() => {
    let stale = false;
    fetchCurrentUser().then(
      (user) => {
        if (stale) return;
        checkFailure.clear();
        if (user) setCheck({ phase: "signed-in", user });
        // Stay on the loading state while the browser moves on, so the page never shows to a signed-out visitor.
        else router.replace(signInHref(currentPath()));
      },
      () => {
        if (stale) return;
        setCheck({ phase: "failed" });
        checkFailure.fail(
          "We couldn't check that you're signed in just now. Nothing is lost. Check your connection and try again.",
          { label: "Try again", onClick: retry },
        );
      },
    );
    return () => {
      stale = true;
    };
  }, [router, attempt, retry]);

  // The toast belongs to the gate: it goes when the gate does.
  useEffect(() => () => checkFailure.clear(), []);

  const endSession = useCallback(() => {
    router.replace(signInHref(currentPath()));
  }, [router]);

  const session = useMemo(
    () => (check.phase === "signed-in" ? { user: check.user, endSession } : null),
    [check, endSession],
  );

  if (session) {
    return (
      <SessionContext.Provider value={session}>
        {/* A page that holds no Items (the empty Library) centres itself in the space under the bar, by
            auto margins in this column; a page that fills the space (a list, a form) stays at the top. */}
        <HeaderRowProvider>
          <div className="flex min-h-dvh flex-col">
            <AppTopBar user={session.user} />
            {/* As wide as the app and no padding: each page sets its own width and padding. */}
            <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col">{children}</main>
          </div>
        </HeaderRowProvider>
      </SessionContext.Provider>
    );
  }

  // Failed: the toast says so and offers the retry; the page area stays empty rather than loading forever.
  if (check.phase === "failed") return null;

  return <SessionChecking />;
}
