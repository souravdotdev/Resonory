import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "../site-footer";
import { SiteNav } from "../site-nav";

export const metadata: Metadata = {
  title: "Privacy · Resonory",
  description:
    "What the Resonory waitlist stores when you join, why, and how to ask to be removed.",
  alternates: { canonical: "/privacy" },
};

const contactEmail = "hello@resonory.com";
const removalHref = `mailto:${contactEmail}?subject=${encodeURIComponent("Remove me from the waitlist")}`;

const linkClass =
  "rounded-sm text-text-heading underline decoration-control-border underline-offset-4 transition-colors duration-150 ease-spring hover:decoration-text-heading focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text-heading";

/** DESIGN.md's `heading` (20/26 at 525) and `body` (15/24 at 400, Body tier). */
const headingClass = "text-xl/[26px] font-[525] text-text-heading";
const bodyClass = "text-[15px]/6 text-pretty text-text-body";

export default function PrivacyPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteNav />
      <main
        id="main"
        className="mx-auto w-full max-w-160 flex-1 px-[clamp(20px,5.56vw,80px)] pt-18 pb-24 sm:px-0"
      >
        <article className="flex flex-col gap-8">
          <header className="flex flex-col gap-3">
            <h1 className="text-[32px]/[38px] font-[525] tracking-[-0.005em] text-balance text-text-heading">
              Privacy
            </h1>
            <p className="text-[13px]/5 text-text-muted">Last updated October 28, 2026</p>
          </header>

          <section aria-labelledby="stored" className="flex flex-col gap-3">
            <h2 id="stored" className={headingClass}>
              What we store
            </h2>
            <p className={bodyClass}>When you join the waitlist, we keep three things:</p>
            <ul className={`flex list-disc flex-col gap-2 pl-6 ${bodyClass}`}>
              <li>
                <span className="text-text-heading">Your email address</span>, so we can tell you
                when early access opens.
              </li>
              <li>
                <span className="text-text-heading">Where you came from</span>, such as the site
                that linked you here, so we know which places people hear about Resonory.
              </li>
              <li>
                <span className="text-text-heading">When you joined</span>, as a record of when you
                asked to be on the list.
              </li>
            </ul>
            <p className={bodyClass}>
              That is all. We don&rsquo;t ask for your name, and we don&rsquo;t sell or share the
              list with anyone.
            </p>
          </section>

          <section aria-labelledby="email" className="flex flex-col gap-3">
            <h2 id="email" className={headingClass}>
              When we email you
            </h2>
            <p className={bodyClass}>
              We email you twice, and nothing else: a confirmation when you join, and one when early
              access opens. Joining the waitlist is free.
            </p>
            <p className={bodyClass}>
              AutoSend, our email provider, sends both emails, so it handles your address to deliver
              them.
            </p>
          </section>

          <section aria-labelledby="visits" className="flex flex-col gap-3">
            <h2 id="visits" className={headingClass}>
              Visits to this page
            </h2>
            <p className={bodyClass}>
              We count visits with Vercel Web Analytics. It sets no cookies and doesn&rsquo;t
              connect a visit to your email.
            </p>
          </section>

          <section aria-labelledby="removal" className="flex flex-col gap-3">
            <h2 id="removal" className={headingClass}>
              Leaving the list
            </h2>
            <p className={bodyClass}>
              Email{" "}
              <a href={removalHref} className={linkClass}>
                {contactEmail}
              </a>{" "}
              from the address you signed up with, and we&rsquo;ll delete your entry and reply to
              confirm.
            </p>
          </section>

          <Link
            href="/"
            className="inline-flex h-10 w-max items-center rounded-[10px] border border-control-border bg-surface-strong px-4 text-sm/5 font-[550] tracking-[-0.015em] text-text-heading transition-[border-color,scale] duration-150 ease-spring hover:border-text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text-heading active:scale-97 active:duration-300"
          >
            Back to the main page
          </Link>
        </article>
      </main>
      <SiteFooter />
    </div>
  );
}
