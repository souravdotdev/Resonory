"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@resonory/ui/button";
import { fetchCurrentUser, startGoogleSignIn } from "@/lib/api";
import { navigateTo } from "@/lib/navigate";
import { tryFailure } from "@/lib/notify";
import { safeReturnPath, signInHref } from "@/lib/return-path";
import { DASHBOARD_PATH } from "@/lib/routes";
import { SessionChecking } from "@/components/session-checking";
import { Spinner } from "@/components/spinner";
import { LogoMark } from "@/components/logo-mark";
import { ForgottenItemChip } from "./forgotten-item-chip";
import { GoogleGlyph } from "./glyphs";
import "./sign-in-screen.css";

type Status = "checking" | "ready" | "starting" | "error";
type ErrorKind = "cancelled" | "failed" | "unreachable";

// Calm, plain, sentence-case: what happened, and that nothing is lost.
const MESSAGES: Record<ErrorKind, string> = {
  cancelled: "Sign-in was cancelled, so nothing changed. You can try again whenever you're ready.",
  failed: "Google sign-in didn't finish. Try again in a moment.",
  unreachable: "We couldn't reach Resonory just now. Check your connection and try again.",
};

/** The screen's error toast. Each try at signing in has its own, so a retry that fails at once still shows (see `tryFailure`). */
const signInFailure = tryFailure("sign-in-error");

function fail(kind: ErrorKind) {
  signInFailure.fail(MESSAGES[kind]);
}

const PRIVACY_LINE =
  "Everything in your Library is private to you. Google shares only your name, email and photo.";

/** Product-true forgotten Items as proof, not this visitor's Library. */
const UNLIT_ITEMS = [
  {
    title: "How to remember what you read",
    meta: "Saved 11 months ago · never opened",
    photo: "/photos/save-laptop-notebook.webp",
    className: "absolute top-[12%] left-[4%] -rotate-6",
  },
  {
    title: "Notes on attention, from a quiet week",
    meta: "Saved 6 months ago · never opened",
    photo: "/photos/library-notes.webp",
    className: "absolute top-[14%] right-[5%] rotate-[5deg]",
  },
  {
    title: "Why folders fail people who save",
    meta: "Saved 3 months ago · never opened",
    photo: "/photos/library-lofoten.webp",
    className: "absolute bottom-[12%] left-[6%] rotate-[3deg]",
  },
] as const;

const RETURNED_ITEM = {
  title: "A guide to deep, focused work",
  meta: "Saved 8 months ago · back now",
  photo: "/photos/hero-deep-work.webp",
} as const;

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
 * through the API's authentication, and a cancelled or failed attempt comes back as a calm error toast, with the
 * primary button as the retry: it starts Google again, or, if it was asking who is signed in that failed
 * (the API couldn't be reached), it asks again first. No token is held here: the API owns the Session cookie (ADR 0003).
 */
export function SignInScreen() {
  const router = useRouter();
  const [status, setStatus] = useState<Status>("checking");
  // What "Try again" repeats: asking who is signed in, when that is what failed (the API couldn't be
  // reached), otherwise starting Google sign-in. `attempt` runs the check again.
  const [failedCheck, setFailedCheck] = useState(false);
  const [attempt, setAttempt] = useState(0);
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
      fail(kindFromCode(arrival.current));
      setStatus("error");
      return;
    }

    let stale = false;
    fetchCurrentUser().then(
      (user) => {
        if (stale) return;
        if (user) router.replace(intendedPath() ?? DASHBOARD_PATH);
        else setStatus("ready");
      },
      () => {
        // The API couldn't tell us. Say so, rather than guess that nobody is signed in.
        if (stale) return;
        fail("unreachable");
        setFailedCheck(true);
        setStatus("error");
      },
    );
    return () => {
      stale = true;
    };
  }, [router, attempt]);

  // An error toast belongs to this screen: it goes with it.
  useEffect(() => () => signInFailure.clear(), []);

  // Coming back from Google with the browser's Back button restores this page mid-"starting".
  useEffect(() => {
    function onPageShow(event: PageTransitionEvent) {
      if (event.persisted) setStatus("ready");
    }
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  // "Try again" after the check couldn't reach the API: ask who is signed in again, from the start. A User
  // who is signed in goes on without Google; one who isn't gets the screen.
  function recheck() {
    signInFailure.begin();
    setFailedCheck(false);
    setStatus("checking");
    setAttempt((n) => n + 1);
  }

  function start() {
    signInFailure.begin();
    setFailedCheck(false);
    setStatus("starting");

    // The destination rides through Google in the two addresses the API sends the browser back to: signed
    // in, it lands on the page it was after (or the Library); refused, it lands here, still remembering it.
    const destination = intendedPath();
    startGoogleSignIn({
      callbackURL: `${window.location.origin}${destination ?? DASHBOARD_PATH}`,
      errorCallbackURL: `${window.location.origin}${signInHref(destination ?? DASHBOARD_PATH)}`,
    }).then(navigateTo, (err: unknown) => {
      // A thrown fetch is the network; anything else is the API refusing.
      fail(err instanceof TypeError ? "unreachable" : "failed");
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
    <main className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden px-4 py-12 sm:px-6">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden lg:block">
        {UNLIT_ITEMS.map((item) => (
          <ForgottenItemChip key={item.title} {...item} className={`si-unlit ${item.className}`} />
        ))}
      </div>
      <section className="z-10 flex w-full max-w-[480px] flex-col items-center gap-10 text-center lg:gap-12">
        <LogoMark className="si-stack si-mark h-[22px] w-fit text-text-heading" />

        <div className="flex flex-col items-center gap-6">
          <div aria-hidden="true" className="pointer-events-none lg:absolute lg:inset-0">
            <div className="si-back lg:absolute lg:right-[5%] lg:bottom-[14%]">
              <ForgottenItemChip {...RETURNED_ITEM} returned className="lg:-rotate-[4deg]" />
            </div>
          </div>
          <h1 className="si-stack si-copy text-[36px] leading-[1.06] font-[525] tracking-[-0.01em] text-text-heading sm:text-[48px] lg:text-[56px]">
            You saved it. Resonory brings it back.
          </h1>
          <p className="si-stack si-lead max-w-[30em] text-[17px] leading-7 text-text-body">
            Sign in or create your Library. The things you saved online start finding their way back
            to you.
          </p>

          <div className="flex w-full flex-col items-center gap-4">
            <Button
              className="w-full sm:w-fit"
              onClick={status === "error" && failedCheck ? recheck : start}
              disabled={busy}
            >
              {busy ? <Spinner /> : <GoogleGlyph className="size-[18px]" />}
              {label}
            </Button>
            <p role="status" className="sr-only">
              {status === "starting" ? "Opening Google to sign in." : ""}
            </p>
            <p className="si-fade max-w-[34em] text-[13px] leading-5 text-text-muted">
              {PRIVACY_LINE}
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
