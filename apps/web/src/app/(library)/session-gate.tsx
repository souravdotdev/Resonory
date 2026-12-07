"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@resonory/ui/button";
import type { MeResponse } from "@resonory/shared/schemas/auth";
import { fetchCurrentUser } from "@/lib/api";
import { signInHref } from "@/lib/return-path";
import { LogoLockup } from "@/components/logo-lockup";
import { Spinner } from "@/components/spinner";
import { AppTopBar } from "./app-top-bar";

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

function currentPath(): string {
  return window.location.pathname + window.location.search + window.location.hash;
}

/**
 * Guards the signed-in pages. It asks the API who is signed in before showing anything: a loading state
 * while that is pending (so neither the pages nor sign-in flash), sign-in (and back, via `?next=`) when
 * the API says there is no Session, and the signed-in shell around the page when there is one. Any other
 * failure is shown as an error with a retry; it is never taken for being signed out.
 */
export function SessionGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [check, setCheck] = useState<Check>({ phase: "checking" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let stale = false;
    fetchCurrentUser().then(
      (user) => {
        if (stale) return;
        if (user) setCheck({ phase: "signed-in", user });
        // Stay on the loading state while the browser moves on, so the page never shows to a signed-out visitor.
        else router.replace(signInHref(currentPath()));
      },
      () => {
        if (!stale) setCheck({ phase: "failed" });
      },
    );
    return () => {
      stale = true;
    };
  }, [router, attempt]);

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
        <AppTopBar user={session.user} />
        {/* The inherited pages keep their 720px column until the Library grid replaces them. */}
        <main className="mx-auto max-w-[720px] px-4 py-8 sm:px-6">{children}</main>
      </SessionContext.Provider>
    );
  }

  return (
    <>
      <header className="flex h-14 items-center px-4 sm:px-6">
        <LogoLockup className="h-[22px] w-fit text-text-heading" />
      </header>
      <main className="mx-auto flex max-w-[400px] flex-col items-center gap-6 px-4 pt-24 text-center">
        {check.phase === "failed" ? (
          <>
            <p role="alert" className="text-[15px] leading-6 text-text-body">
              We couldn&apos;t check your Session just now. Nothing is lost. Check your connection
              and try again.
            </p>
            <Button
              variant="secondary"
              onClick={() => {
                setCheck({ phase: "checking" });
                setAttempt((n) => n + 1);
              }}
            >
              Try again
            </Button>
          </>
        ) : (
          <p role="status" className="flex items-center gap-2 text-sm/5 text-text-secondary">
            <Spinner />
            Checking your Session
          </p>
        )}
      </main>
    </>
  );
}
