/**
 * The new key, shown once, right after it is created. It lives only in the `value` the page holds in memory:
 * nothing here writes it to storage, the address, logs or analytics. A polite live region says it is ready
 * (a screen reader would otherwise miss content that appears after a click).
 */
export function RevealedKey({ value }: { value: string }) {
  return (
    <div className="flex flex-col gap-3">
      <p aria-live="polite" className="sr-only">
        Your API key is ready. Copy it now, before you leave this page.
      </p>
      <input
        readOnly
        aria-label="Your API key"
        value={value}
        spellCheck={false}
        autoComplete="off"
        onFocus={(event) => event.currentTarget.select()}
        className="h-10 w-full min-w-0 rounded-[10px] border border-control-border bg-surface-strong px-3 text-[15px] leading-6 text-text-heading outline-offset-2 outline-text-heading focus-visible:outline-2 focus-visible:outline-solid"
      />
      <p>This is the only time your key is shown. Copy it now: it won't be shown again.</p>
    </div>
  );
}
