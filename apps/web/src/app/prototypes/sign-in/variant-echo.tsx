import { Button } from "@resonory/ui/button";
import { Card } from "@resonory/ui/card";
import { GoogleGlyph, LogoMark, PRIVACY_LINE, Spinner, type VariantProps } from "./shared";

/**
 * Echo. Axis: personality and motion. A split screen that shows what Resonory does while you sign in:
 * on the right a forgotten save warms up and a Cue says you saved something like it. Plays once on
 * arrival (about 2.4s on the spring); under reduced motion it simply starts in its final state.
 */
export function Echo({ signIn }: VariantProps) {
  const { status, error, busy, start } = signIn;

  const label =
    status === "checking"
      ? "Checking your Session"
      : status === "starting"
        ? "Opening Google"
        : status === "error"
          ? "Try again"
          : "Continue with Google";

  return (
    <main className="mx-auto grid min-h-dvh max-w-[1440px] grid-cols-1 content-start gap-12 px-4 pt-6 pb-28 sm:px-6 lg:grid-cols-2 lg:content-stretch lg:items-center lg:gap-16 lg:px-12">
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
              {error.message}
            </p>
          ) : null}

          <div className="flex flex-col gap-4">
            <Button className="w-full sm:w-fit" onClick={start} disabled={busy}>
              {busy ? <Spinner /> : <GoogleGlyph className="size-4" />}
              {label}
            </Button>
            <p role="status" className="sr-only">
              {status === "starting" ? "Opening Google to sign in." : ""}
            </p>
            <p className="max-w-[34em] text-[13px] leading-5 text-text-muted">{PRIVACY_LINE}</p>
          </div>
        </div>
      </section>

      {/* The picture of Resurfacing. Decorative: the words beside it say everything it does. */}
      <section aria-hidden="true" className="flex flex-col gap-3 lg:max-w-[440px]">
        <div className="proto-rise" style={{ "--proto-delay": "100ms" } as React.CSSProperties}>
          <Card>
            <div className="flex gap-3">
              <div className="size-11 shrink-0 rounded-lg bg-surface-strong" />
              <div className="flex min-w-0 flex-col justify-center">
                <p
                  className="proto-warm truncate text-sm/5 font-[550] tracking-[-0.015em] text-text-heading"
                  style={{ "--proto-delay": "900ms" } as React.CSSProperties}
                >
                  Why small teams ship slower as they grow
                </p>
                <p className="text-[13px] leading-5 text-text-secondary">
                  Saved 8 months ago · never opened
                </p>
              </div>
            </div>
          </Card>
        </div>

        <div
          className="proto-rise flex items-start gap-3 rounded-[14px] border border-hairline bg-surface-strong px-3 py-2.5"
          style={{ "--proto-delay": "1800ms" } as React.CSSProperties}
        >
          <span
            className="proto-dot mt-[7px] size-2 shrink-0 rounded-full bg-accent"
            style={{ "--proto-delay": "2100ms" } as React.CSSProperties}
          />
          <div className="min-w-0">
            <p className="text-[13px] leading-5 font-[550] tracking-[-0.015em] text-text-heading">
              You saved something like this
            </p>
            <p className="text-[13px] leading-5 text-text-secondary">
              While you draft a note about team size, the save above comes back.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
