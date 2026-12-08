"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@resonory/ui/button";
import { fetchCurrentUser, startGoogleSignIn } from "@/lib/api";
import { navigateTo } from "@/lib/navigate";
import { safeReturnPath, signInHref } from "@/lib/return-path";
import { SessionChecking } from "@/components/session-checking";
import { Spinner } from "@/components/spinner";
import { GoogleGlyph, LogoMark } from "./glyphs";
import { SignInDemo } from "./sign-in-demo";

type Status = "checking" | "ready" | "starting" | "error";
type ErrorKind = "cancelled" | "failed" | "unreachable";

// Calm, plain, sentence-case: what happened, and that nothing is lost.
const MESSAGES: Record<ErrorKind, string> = {
  cancelled: "Sign-in was cancelled, so nothing changed. You can try again whenever you're ready.",
  failed: "Google sign-in didn't finish. Try again in a moment.",
  unreachable: "We couldn't reach Resonory just now. Check your connection and try again.",
};

const PRIVACY_LINE =
  "Everything in your Library is private to you. Google shares only your name, email and photo.";

// Better Auth sends the browser back to `errorCallbackURL?error=<code>`; Google's "the person said no" is
// `access_denied`, which it passes through (in either case).
function kindFromCode(code: string): ErrorKind {
  return code.toLowerCase() === "access_denied" ? "cancelled" : "failed";
}

// Where the visitor was headed before being sent here (`?next=`), if it is a safe same-origin path.
function intendedPath(): string | null {
  return safeReturnPath(new URL(window.location.href).searchParams.get("next"));
}

/**
 * The sign-in screen. A signed-in User is sent to the page they were after (or their Library), a signed-out one can start Google sign-in
 * through the API's authentication, and a cancelled or failed attempt comes back as a calm message with a
 * retry. No token is held here: the API owns the Session cookie (ADR 0003).
 */
export function SignInScreen() {
  const router = useRouter();
  const [status, setStatus] = useState<Status>("checking");
  const [error, setError] = useState<ErrorKind | null>(null);
  // The `error` the API sent us back with is read once and removed from the address (the effect runs
  // twice in development, so the first run must not be the only one to see it).
  const arrival = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    if (arrival.current === undefined) {
      const url = new URL(window.location.href);
      arrival.current = url.searchParams.get("error");
      if (arrival.current !== null) {
        url.searchParams.delete("error");
        window.history.replaceState(null, "", url);
      }
    }
    if (arrival.current !== null) {
      setError(kindFromCode(arrival.current));
      setStatus("error");
      return;
    }

    let stale = false;
    fetchCurrentUser().then(
      (user) => {
        if (stale) return;
        if (user) router.replace(intendedPath() ?? "/");
        else setStatus("ready");
      },
      () => {
        // The API couldn't tell us. Say so, rather than guess that nobody is signed in.
        if (stale) return;
        setError("unreachable");
        setStatus("error");
      },
    );
    return () => {
      stale = true;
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

  function start() {
    setError(null);
    setStatus("starting");

    // The destination rides through Google in the two addresses the API sends the browser back to: signed
    // in, it lands on the page it was after (or the Library); refused, it lands here, still remembering it.
    const destination = intendedPath();
    startGoogleSignIn({
      callbackURL: `${window.location.origin}${destination ?? "/"}`,
      errorCallbackURL: `${window.location.origin}${signInHref(destination ?? "/")}`,
    }).then(navigateTo, (err: unknown) => {
      // A thrown fetch is the network; anything else is the API refusing.
      setError(err instanceof TypeError ? "unreachable" : "failed");
      setStatus("error");
    });
  }

  // Nothing of the screen shows until the API says nobody is signed in, so a signed-in User never sees it.
  if (status === "checking") return <SessionChecking />;

  const busy = status === "starting";
  const label =
    status === "starting"
      ? "Opening Google"
      : status === "error"
        ? "Try again"
        : "Continue with Google";

  return (
    <main className="mx-auto grid min-h-dvh max-w-[1440px] grid-cols-1 content-start gap-12 px-4 pt-6 pb-12 sm:px-6 lg:grid-cols-2 lg:content-stretch lg:items-center lg:gap-16 lg:px-12">
      <section className="flex flex-col gap-10 lg:gap-12">
        <LogoMark className="h-[22px] w-fit text-text-heading" />

        <div className="flex max-w-[480px] flex-col gap-6">
          <h1 className="text-[36px] leading-[1.06] font-[525] tracking-[-0.01em] text-text-heading sm:text-[48px] lg:text-[56px]">
            You saved it. Resonory brings it back.
          </h1>
          <p className="max-w-[30em] text-[17px] leading-7 text-text-body">
            Sign in to your Library and the things you saved online start finding their way back to
            you.
          </p>

          {error ? (
            <p
              role="alert"
              className="rounded-[14px] border border-danger bg-surface-strong px-3 py-2.5 text-[13px] leading-5 text-text-body"
            >
              {MESSAGES[error]}
            </p>
          ) : null}

          <div className="flex flex-col gap-4">
            <Button className="w-full sm:w-fit" onClick={start} disabled={busy}>
              {busy ? <Spinner /> : <GoogleGlyph className="size-[18px]" />}
              {label}
            </Button>
            <p role="status" className="sr-only">
              {status === "starting" ? "Opening Google to sign in." : ""}
            </p>
            <p className="max-w-[34em] text-[13px] leading-5 text-text-muted">{PRIVACY_LINE}</p>
          </div>
        </div>
      </section>

      <SignInDemo />
    </main>
  );
}
