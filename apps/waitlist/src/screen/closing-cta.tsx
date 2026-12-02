"use client";

import Image from "next/image";
import { motion } from "motion/react";
import { SPRING } from "@/motion/spring";
import { HIDDEN, SHOWN, STAGGER, rise, stagger, useReveal } from "@/motion/reveal";
import { WaitlistForm } from "@/waitlist/waitlist-form";
import { FinePrint, Lead } from "./copy";

/** The pile of saves over the heading, left to right, each overlapping the last. */
const PILE = [
  "/photos/library-lofoten.webp",
  "/photos/library-notes.webp",
  "/photos/library-salad.webp",
  "/photos/hero-deep-work.webp",
];

const MotionLead = motion.create(Lead);
const MotionFinePrint = motion.create(FinePrint);

/** The pile first, then the heading, the promise, the form and the fine print. */
const SECTION = stagger(STAGGER * 2);
/** The saves land one on top of the last, each a little after the one before. */
const PILE_STACK = stagger(0.08);
/** A save dropping onto the pile from just above it. */
const PILE_SAVE = {
  [HIDDEN]: { opacity: 0, y: -12, scale: 0.96 },
  [SHOWN]: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.6, ease: SPRING } },
};
const PART = rise(16);

/**
 * The closing call to action: a small pile of saves, the heading, the
 * two-email promise, the second signup form and the browsers it works in.
 * As it scrolls into view the saves drop onto the pile one by one, then
 * the rest rises into place beneath them, once.
 */
export function ClosingCta() {
  const { key, ...reveal } = useReveal("closing-cta");

  return (
    <section aria-labelledby="closing-cta" className="px-[clamp(20px,5.56vw,80px)] pt-24 pb-28">
      <motion.div
        key={key}
        {...reveal}
        variants={SECTION}
        className="mx-auto flex max-w-[560px] flex-col items-center text-center"
      >
        <motion.div aria-hidden="true" variants={PILE_STACK} className="mb-7 flex items-center">
          {PILE.map((src, index) => (
            <motion.div
              key={src}
              variants={PILE_SAVE}
              style={{ zIndex: index + 1 }}
              className="relative not-first:-ml-3.5"
            >
              <Image
                src={src}
                alt=""
                width={56}
                height={56}
                className="block size-14 rounded-xl border-[3px] border-canvas object-cover shadow-[0_12px_24px_-12px_rgb(0_0_0/0.9)]"
              />
            </motion.div>
          ))}
        </motion.div>
        <motion.h2
          variants={PART}
          id="closing-cta"
          className="text-[clamp(32px,3.4vw,44px)] leading-[1.1] font-[525] tracking-[-0.01em] text-balance text-text-heading"
        >
          Stop losing the things you save
        </motion.h2>
        <MotionLead variants={PART} className="mt-4 max-w-[30em]">
          Join the waitlist for early access. Two emails, nothing else: a welcome now, and one when
          your invite is ready.
        </MotionLead>
        <motion.div variants={PART} className="mt-8 flex w-full justify-center">
          <WaitlistForm />
        </motion.div>
        <MotionFinePrint variants={PART}>Works in all Chromium-based browsers.</MotionFinePrint>
      </motion.div>
    </section>
  );
}
