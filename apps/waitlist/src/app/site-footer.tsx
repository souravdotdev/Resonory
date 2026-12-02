import Link from "next/link";

/**
 * The footer every page shares: a full-width dashed rule, then "© <this year>
 * Resonory" on the left and the Privacy link on the right. `children` (the home page's
 * photo credit line) sits under them.
 */
export function SiteFooter({ children }: { children?: React.ReactNode }) {
  return (
    <footer className="mt-4 text-[13px] leading-5 text-text-muted">
      <div
        role="presentation"
        className="h-px bg-[repeating-linear-gradient(90deg,rgb(255_255_255/0.16)_0_10px,transparent_10px_20px)]"
      />
      <div className="px-[clamp(20px,5.56vw,80px)] pt-5 pb-6">
        <div className="flex items-center justify-between gap-4">
          <span>&copy; {new Date().getFullYear()} Resonory</span>
          <Link
            href="/privacy"
            className="inline-flex min-h-11 items-center rounded-sm text-text-secondary underline decoration-text-secondary/50 decoration-1 underline-offset-4 transition-[text-decoration-color] duration-200 ease-spring hover:text-text-secondary hover:decoration-text-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text-heading"
          >
            Privacy
          </Link>
        </div>
        {children}
      </div>
    </footer>
  );
}
