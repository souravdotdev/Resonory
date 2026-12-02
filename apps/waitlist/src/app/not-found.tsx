import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "./site-footer";
import { SiteNav } from "./site-nav";

export const metadata: Metadata = {
  title: "Page not found · Resonory",
  robots: { index: false },
};

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteNav />
      <main
        id="main"
        className="mx-auto flex w-full max-w-160 flex-1 flex-col items-center justify-center gap-3 px-[clamp(20px,5.56vw,80px)] py-18 text-center sm:px-0"
      >
        <h1 className="text-[32px]/[38px] font-[525] tracking-[-0.005em] text-balance text-text-heading">
          We could not find that page
        </h1>
        <p className="max-w-[30em] text-[17px]/7 text-pretty text-text-body">
          The link may be old or mistyped. You can still join the waitlist from the main page.
        </p>
        <Link
          href="/"
          className="mt-7 inline-flex h-10 items-center rounded-[10px] bg-accent px-4 text-sm/5 font-[550] tracking-[-0.015em] text-on-accent transition-[background-color,scale] duration-150 ease-spring hover:bg-accent-active focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text-heading active:scale-97 active:bg-accent-active active:duration-300"
        >
          Back to the main page
        </Link>
      </main>
      <SiteFooter />
    </div>
  );
}
