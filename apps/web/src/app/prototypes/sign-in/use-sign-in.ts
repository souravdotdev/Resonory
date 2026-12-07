"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { env } from "@/env";
import { fetchCurrentUser } from "@/lib/api";

export type SignInErrorKind = "cancelled" | "failed" | "unreachable";

export interface SignInError {
  kind: SignInErrorKind;
  /** Calm, plain, sentence-case copy for the User. */
  message: string;
}

export type SignInStatus = "checking" | "ready" | "starting" | "error";

export interface SignIn {
  status: SignInStatus;
  error: SignInError | null;
  /** True while the screen should not accept another click (checking the Session or leaving for Google). */
  busy: boolean;
  /** Starts Google sign-in; also the retry after an error. */
  start: () => void;
}

const MESSAGES: Record<SignInErrorKind, string> = {
  cancelled: "Sign-in was cancelled, so nothing changed. You can try again whenever you're ready.",
  failed: "Google sign-in didn't finish. Try again in a moment.",
  unreachable: "We couldn't reach Resonory just now. Check your connection and try again.",
};

function toError(kind: SignInErrorKind): SignInError {
  return { kind, message: MESSAGES[kind] };
}

// Better Auth sends the browser back to `errorCallbackURL?error=<code>`; Google's "the person said no" is
// `access_denied` (Better Auth passes it through, so it may come back in either case).
function errorKindFromCode(code: string): SignInErrorKind {
  return code.toLowerCase() === "access_denied" ? "cancelled" : "failed";
}

// The prototype's own preview switch (`?state=error|cancelled|unreachable|loading`), so each state can be
// looked at without Google credentials. It never affects the real flow.
function previewState(): { error?: SignInError; starting?: boolean } {
  const state = new URLSearchParams(window.location.search).get("state");
  if (state === "loading") return { starting: true };
  if (state === "cancelled" || state === "failed" || state === "unreachable") {
    return { error: toError(state) };
  }
  return {};
}

/**
 * The behaviour every sign-in variant shares, so they differ in presentation and not in logic:
 * a signed-in User is sent to their Library, a signed-out one can start Google sign-in through the API's
 * Better Auth endpoint, and a cancelled or failed attempt comes back as a calm message with a retry.
 * No token is ever held here: the API owns the Session cookie (ADR 0003).
 */
export function useSignIn(): SignIn {
  const router = useRouter();
  const [status, setStatus] = useState<SignInStatus>("checking");
  const [error, setError] = useState<SignInError | null>(null);
  const arrivalCode = useRef<string | null | undefined>(undefined);

  // On arrival: surface a failure the API sent us back with, then check for an existing Session.
  useEffect(() => {
    const preview = previewState();
    // Read the error once and keep it: the effect runs twice in development, and the first run strips it.
    if (arrivalCode.current === undefined) {
      const url = new URL(window.location.href);
      arrivalCode.current = url.searchParams.get("error");
      if (arrivalCode.current !== null) {
        // Strip the error so a reload shows a fresh screen; keep the rest (the picker's `v`).
        url.searchParams.delete("error");
        window.history.replaceState(null, "", url);
      }
    }
    const code = arrivalCode.current;

    if (preview.starting) {
      setStatus("starting");
      return;
    }
    const arrivedWith = preview.error ?? (code !== null ? toError(errorKindFromCode(code)) : null);
    if (arrivedWith) {
      setError(arrivedWith);
      setStatus("error");
      return;
    }

    let cancelled = false;
    fetchCurrentUser().then(
      (user) => {
        if (cancelled) return;
        if (user) router.replace("/");
        else setStatus("ready");
      },
      () => {
        // The API couldn't tell us. Show the screen with a calm note rather than guess "signed out".
        if (cancelled) return;
        setError(toError("unreachable"));
        setStatus("error");
      },
    );
    return () => {
      cancelled = true;
    };
  }, [router]);

  // Coming back from Google with the browser's Back button restores this page mid-"starting".
  useEffect(() => {
    function onPageShow(event: PageTransitionEvent) {
      if (event.persisted) setStatus("ready");
    }
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  const start = useCallback(() => {
    setError(null);
    setStatus("starting");

    const here = new URL(window.location.href);
    here.searchParams.delete("error");
    here.searchParams.delete("state");

    // Better Auth's social sign-in: it answers with Google's authorization URL, and sets its state cookie
    // on this response (hence credentials). Success returns to the Library; any failure returns here.
    fetch(`${env.NEXT_PUBLIC_API_URL}/api/auth/sign-in/social`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        provider: "google",
        callbackURL: `${window.location.origin}/`,
        errorCallbackURL: here.toString(),
      }),
    })
      .then(async (res) => {
        if (!res.ok) throw new Error(`sign-in failed: ${res.status}`);
        const body: unknown = await res.json();
        const target =
          typeof body === "object" && body !== null && "url" in body && typeof body.url === "string"
            ? body.url
            : null;
        if (!target) throw new Error("sign-in failed: no authorization URL");
        window.location.assign(target);
      })
      .catch((err: unknown) => {
        // A thrown fetch is the network; anything else is the API refusing.
        setError(toError(err instanceof TypeError ? "unreachable" : "failed"));
        setStatus("error");
      });
  }, []);

  return { status, error, busy: status === "checking" || status === "starting", start };
}
