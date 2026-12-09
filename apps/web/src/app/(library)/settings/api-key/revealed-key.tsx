import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "@phosphor-icons/react";
import { clearFailure, showFailure } from "@/lib/notify";

const COPY_FAILED = "api-key-copy-failed";

/** How long "Copied" stays before the button offers Copy again. */
const COPIED_MS = 2000;

/**
 * The new key, shown once, right after it is created, with a Copy button. It lives only in the `value` the
 * page holds in memory: nothing here writes it to storage, the address, logs or analytics (the clipboard is
 * the User's own act). Polite live regions say the key is ready and, later, that it was copied (a screen
 * reader would otherwise miss content that appears after a click).
 */
export function RevealedKey({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(
    () => () => {
      clearTimeout(timer.current);
      clearFailure(COPY_FAILED);
    },
    [],
  );

  function copy() {
    clearFailure(COPY_FAILED);
    // Through a promise, so a missing clipboard (an insecure page) fails the same way a refusal does.
    Promise.resolve()
      .then(() => navigator.clipboard.writeText(value))
      .then(
        () => {
          setCopied(true);
          clearTimeout(timer.current);
          timer.current = setTimeout(() => setCopied(false), COPIED_MS);
        },
        () => {
          setCopied(false);
          showFailure(
            COPY_FAILED,
            "We couldn't copy your API key. Select it and copy it by hand instead.",
          );
        },
      );
  }

  return (
    <div className="flex flex-col gap-3">
      <p aria-live="polite" className="sr-only">
        Your API key is ready. Copy it now, before you leave this page.
      </p>
      <div className="flex items-center gap-2">
        <input
          readOnly
          aria-label="Your API key"
          value={value}
          spellCheck={false}
          autoComplete="off"
          onFocus={(event) => event.currentTarget.select()}
          className="h-10 w-full min-w-0 rounded-[10px] border border-control-border bg-surface-strong px-3 text-[15px] leading-6 text-text-heading outline-offset-2 outline-text-heading focus-visible:outline-2 focus-visible:outline-solid"
        />
        <button
          type="button"
          aria-label="Copy API key"
          onClick={copy}
          className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-[10px] text-text-secondary outline-offset-2 outline-text-heading transition-colors duration-150 ease-[var(--ease-spring)] hover:bg-fill-hover hover:text-text-heading focus-visible:outline-2 focus-visible:outline-solid"
        >
          {copied ? <Check size={20} aria-hidden /> : <Copy size={20} aria-hidden />}
        </button>
      </div>
      <p aria-live="polite" className="min-h-5 text-success">
        {copied ? "Copied" : null}
      </p>
      <p>
        This is the only time your key is shown, and it won&apos;t be shown again. Copy it before
        you leave this page. If you lose it, revoke it and create a new one.
      </p>
    </div>
  );
}
