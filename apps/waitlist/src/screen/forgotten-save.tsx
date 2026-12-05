"use client";

import Image from "next/image";
import { motion, type Transition } from "motion/react";
import { useReducedMotion } from "@/motion/reduced-motion";
import { SPRING } from "@/motion/spring";
import {
  FORGOTTEN_SAVE_NEW_META,
  FORGOTTEN_SAVE_OLD_META,
  FORGOTTEN_SAVE_TITLE,
} from "./hero-copy";

const RESTING_SHADOW = "0 16px 32px -18px rgba(0, 0, 0, 0.9)";

/**
 * The canvas's `rs-fs-back`: invisible 48px below and grey, then at half
 * time in place at half opacity, still grey, then in full colour. The spring
 * runs once per keyframe segment, as a CSS keyframe's timing function does.
 * The shadow is only set at the end, so it eases in across the whole rise.
 */
const RISE: Transition = {
  duration: 1.7,
  delay: 0.3,
  times: [0, 0.5, 1],
  ease: [SPRING, SPRING],
  boxShadow: { duration: 1.7, delay: 0.3, ease: SPRING },
};

/**
 * The Item above the headline: a save forgotten for months comes back. On
 * load it rises from below in grey, regains its colour, its meta line
 * crossfades from "never opened" to "back now", and a dot rises on its top
 * right corner. It plays once. Under reduced motion it rests on that last
 * frame. Screen readers hear one sentence for the whole card.
 */
export function ForgottenSave() {
  // Keyed on it, so the card remounts still once the preference is read.
  const still = useReducedMotion();

  return (
    <motion.div
      key={still ? "still" : "moving"}
      role="img"
      aria-label="A forgotten save, A guide to deep, focused work, saved 8 months ago and never opened, comes back"
      initial={
        still
          ? false
          : { opacity: 0, y: 48, filter: "grayscale(1)", boxShadow: "0 0 0 0 rgba(0, 0, 0, 0)" }
      }
      animate={{
        opacity: [0, 0.5, 1],
        y: [48, 0, 0],
        filter: ["grayscale(1)", "grayscale(1)", "grayscale(0)"],
        boxShadow: ["0 0 0 0 rgba(0, 0, 0, 0)", RESTING_SHADOW],
      }}
      transition={RISE}
      className="relative mb-7 flex items-center gap-3 rounded-xl border border-hairline bg-surface-card py-2 pr-3.5 pl-2 text-left"
    >
      <Image
        src="/photos/hero-deep-work.webp"
        alt=""
        width={44}
        height={44}
        preload
        className="block size-11 flex-none rounded-lg object-cover object-[40%_40%]"
      />
      <span className="flex min-w-0 flex-col">
        <span className="text-sm leading-5 font-[550] tracking-[-0.015em] whitespace-nowrap text-text-heading">
          {FORGOTTEN_SAVE_TITLE}
        </span>
        <span className="grid text-[13px] leading-5 whitespace-nowrap text-text-secondary">
          {!still && (
            <motion.span
              className="[grid-area:1/1]"
              initial={{ opacity: 1 }}
              animate={{ opacity: 0 }}
              transition={{ duration: 0.5, delay: 1.5, ease: SPRING }}
            >
              {FORGOTTEN_SAVE_OLD_META}
            </motion.span>
          )}
          <motion.span
            className="[grid-area:1/1]"
            initial={still ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 1.6, ease: SPRING }}
          >
            {FORGOTTEN_SAVE_NEW_META}
          </motion.span>
        </span>
      </span>
      <motion.span
        aria-hidden="true"
        className="absolute -top-[7px] -right-[7px] box-border size-4 rounded-full border-[3px] border-canvas bg-accent"
        initial={still ? false : { opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 1.7, ease: SPRING }}
      />
    </motion.div>
  );
}
