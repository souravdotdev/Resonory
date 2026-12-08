import { LogoLockup } from "@/components/logo-lockup";
import { Spinner } from "@/components/spinner";

/**
 * The calm loading state while the API is asked who is signed in. Shown by `SessionGate` and by the
 * sign-in screen alike, so a visitor never sees a page that is not theirs to see while the check is pending.
 * Children replace the "Checking you're signed in" line (the gate puts its failed-check retry there).
 */
export function SessionChecking({ children }: { children?: React.ReactNode }) {
  return (
    <>
      <header className="flex h-14 items-center px-4 sm:px-6">
        <LogoLockup className="h-[22px] w-fit text-text-heading" />
      </header>
      <main className="mx-auto flex max-w-[400px] flex-col items-center gap-6 px-4 pt-24 text-center">
        {children ?? (
          <p role="status" className="flex items-center gap-2 text-sm/5 text-text-secondary">
            <Spinner />
            Checking you&apos;re signed in
          </p>
        )}
      </main>
    </>
  );
}
