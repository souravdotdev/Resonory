import { Button } from "@resonory/ui/button";
import { GoogleGlyph, LogoMark, PRIVACY_LINE, Spinner, type VariantProps } from "./shared";

/**
 * Statement. Axis: interaction model. Type leads, left-aligned, and the sign-in is one row (the way the
 * Library's search field is one row) that carries every state itself: ready, opening Google, and the
 * failure all happen inside the row, so nothing shifts on the page. Motion is the headline and row arriving.
 */
export function Statement({ signIn }: VariantProps) {
  const { status, error, busy, start } = signIn;

  const failed = status === "error" && error !== null;
  const rowText = failed
    ? error.message
    : status === "starting"
      ? "Opening Google…"
      : status === "checking"
        ? "Checking your Session…"
        : "Use your Google identity";

  return (
    <main className="mx-auto flex min-h-dvh max-w-[1440px] flex-col px-4 pt-6 pb-28 sm:px-6 lg:px-12">
      <LogoMark className="h-[22px] w-fit text-text-heading" />

      <div className="flex flex-1 flex-col justify-center gap-8 py-12">
        <div className="proto-rise flex max-w-[760px] flex-col gap-4">
          <h1 className="text-[36px] leading-[1.06] font-[525] tracking-[-0.01em] text-text-heading sm:text-[56px]">
            Your Library is waiting.
          </h1>
          <p className="max-w-[30em] text-[17px] leading-7 text-text-body">
            Resonory keeps what you save online and brings it back when it matters. Sign in to open
            your Library.
          </p>
        </div>

        <div
          className="proto-rise flex max-w-[520px] flex-col gap-3"
          style={{ "--proto-delay": "100ms" } as React.CSSProperties}
        >
          <div
            className={[
              "flex items-center gap-3 rounded-[14px] border bg-surface-card p-1.5 pl-4",
              "[transition:border-color_300ms_var(--ease-spring)]",
              failed ? "border-danger" : "border-hairline",
            ].join(" ")}
          >
            <span
              role={failed ? "alert" : "status"}
              className={[
                "flex min-w-0 flex-1 items-center gap-2 text-[15px] leading-6",
                failed ? "text-text-body" : "text-text-secondary",
              ].join(" ")}
            >
              {busy ? <Spinner /> : failed ? null : <GoogleGlyph className="size-4 shrink-0" />}
              <span className={failed ? "py-1 text-[13px] leading-5" : "truncate"}>{rowText}</span>
            </span>
            <Button
              onClick={start}
              disabled={busy}
              aria-label={failed ? "Try again with Google" : "Continue with Google"}
              className="shrink-0"
            >
              {failed ? "Try again" : "Continue"}
            </Button>
          </div>
          <p className="text-[13px] leading-5 text-text-muted">{PRIVACY_LINE}</p>
        </div>
      </div>
    </main>
  );
}
