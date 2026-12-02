import Image from "next/image";
import { WaitlistForm } from "@/waitlist/waitlist-form";

/** The pile of saves over the heading, left to right, each overlapping the last. */
const PILE = [
  "/photos/library-lofoten.webp",
  "/photos/library-notes.webp",
  "/photos/library-salad.webp",
  "/photos/hero-deep-work.webp",
];

/**
 * The closing call to action: a small pile of saves, the heading, the
 * two-email promise, the second signup form and the browsers it works in.
 */
export function ClosingCta() {
  return (
    <section aria-labelledby="closing-cta" className="px-[clamp(20px,5.56vw,80px)] pt-24 pb-28">
      <div className="mx-auto flex max-w-[560px] flex-col items-center text-center">
        <div aria-hidden="true" className="mb-7 flex items-center">
          {PILE.map((src, index) => (
            <Image
              key={src}
              src={src}
              alt=""
              width={56}
              height={56}
              style={{ zIndex: index + 1 }}
              className="relative block size-14 rounded-xl border-[3px] border-canvas object-cover shadow-[0_12px_24px_-12px_rgb(0_0_0/0.9)] not-first:-ml-3.5"
            />
          ))}
        </div>
        <h2
          id="closing-cta"
          className="text-[clamp(32px,3.4vw,44px)] leading-[1.1] font-[525] tracking-[-0.01em] text-balance text-text-heading"
        >
          Stop losing the things you save
        </h2>
        <p className="mt-4 max-w-[30em] text-[15px] leading-6 text-pretty text-text-body sm:text-[17px] sm:leading-7">
          Join the waitlist for early access. Two emails, nothing else: a welcome now, and one when
          your invite is ready.
        </p>
        <WaitlistForm className="mt-8" />
        <p className="mt-4 text-[13px] leading-5 text-text-muted">
          Works in all Chromium-based browsers.
        </p>
      </div>
    </section>
  );
}
