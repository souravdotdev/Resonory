import { Button } from "@resonory/ui/button";
import { Card } from "@resonory/ui/card";
import {
  GoogleGlyph,
  LogoMark,
  PRIVACY_LINE,
  Spinner,
  WHAT_IT_IS,
  type VariantProps,
} from "./shared";

/**
 * Quiet. Axis: layout and density. One centred card on the bare canvas, nothing else on the screen: the
 * least a sign-in can be. Motion is a single 300ms fade on arrival.
 */
export function Quiet({ signIn }: VariantProps) {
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
    <main className="grid min-h-dvh place-items-center px-4 pt-6 pb-24">
      <Card className="proto-fade w-full max-w-[400px]">
        <div className="flex flex-col gap-6 p-4 sm:p-6">
          <LogoMark className="h-[22px] text-text-heading" />

          <div className="flex flex-col gap-2">
            <h1 className="text-[32px] leading-[38px] font-[525] tracking-[-0.005em] text-text-heading">
              Sign in to Resonory
            </h1>
            <p className="text-[15px] leading-6 text-text-body">{WHAT_IT_IS}</p>
          </div>

          {error ? (
            <p
              role="alert"
              className="rounded-[10px] border border-danger px-3 py-2.5 text-[13px] leading-5 text-text-body"
            >
              {error.message}
            </p>
          ) : null}

          <div className="flex flex-col gap-3">
            <Button className="w-full" onClick={start} disabled={busy}>
              {busy ? <Spinner /> : <GoogleGlyph className="size-4" />}
              {label}
            </Button>
            {/* Announces the quiet states to a screen reader; the button already shows them. */}
            <p role="status" className="sr-only">
              {status === "starting" ? "Opening Google to sign in." : ""}
            </p>
            <p className="text-[13px] leading-5 text-text-muted">{PRIVACY_LINE}</p>
          </div>
        </div>
      </Card>
    </main>
  );
}
