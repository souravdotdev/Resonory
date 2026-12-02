"use client";

import type { Variants } from "motion/react";
import { useReducedMotion } from "./reduced-motion";
import { SPRING } from "./spring";

/**
 * How the waitlist page's sections arrive: the hero on load, the rest as
 * they scroll into view. A
 * section's container takes `useReveal()`'s props; the parts inside declare
 * `rise(…)` (or their own `hidden` and `shown` variants) and motion hands
 * the label down, staggered in DOM order. Each section plays once.
 *
 * DESIGN.md's "surfaces arriving": 600ms on the spring, transform and
 * opacity only. Under reduced motion every part starts at `shown`.
 */
export const HIDDEN = "hidden";
export const SHOWN = "shown";

/** Surfaces arriving, in seconds. */
const ARRIVE = 0.6;

/** The gap between one part's start and the next's, in seconds. */
export const STAGGER = 0.06;

/** A part that rises `distance` pixels into place as it fades in. */
export function rise(distance: number): Variants {
  return {
    [HIDDEN]: { opacity: 0, y: distance },
    [SHOWN]: { opacity: 1, y: 0, transition: { duration: ARRIVE, ease: SPRING } },
  };
}

/** A container that staggers its parts, `delay` seconds after it starts. */
export function stagger(gap = STAGGER, delay = 0): Variants {
  return {
    [HIDDEN]: {},
    [SHOWN]: { transition: { staggerChildren: gap, delayChildren: delay } },
  };
}

/**
 * The props for the container `name`: it reveals once, when a fifth of it
 * is on screen, or as soon as the page loads with `onLoad` (the hero, which
 * is on screen from the start). Pass `key` on its own (`const { key,
 * ...reveal } = useReveal("grid")`): the container remounts still once the
 * reduced-motion preference is read after hydration.
 */
export function useReveal(name: string, { onLoad = false } = {}) {
  const still = useReducedMotion();
  if (still) return { key: `${name}-still`, initial: false, animate: SHOWN } as const;
  if (onLoad) return { key: `${name}-moving`, initial: HIDDEN, animate: SHOWN } as const;
  return {
    key: `${name}-moving`,
    initial: HIDDEN,
    whileInView: SHOWN,
    viewport: { once: true, amount: 0.2 },
  } as const;
}
