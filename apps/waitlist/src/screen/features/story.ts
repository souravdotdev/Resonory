import type { TargetAndTransition, Transition, Variants } from "motion/react";

/**
 * How a feature card's illustration tells its story. The card sets one of
 * two variant labels on the illustration and motion hands it down to every
 * `motion` element inside that declares `variants`:
 *
 * - `rest`: the final frame. What every visitor sees first, a screenshot
 *   captures, a touch screen keeps, and reduced motion never leaves.
 * - `play`: the story, looping, while a mouse is over the card. Each loop
 *   starts and ends on the final frame, so leaving the card mid-loop eases
 *   back to it.
 *
 * An illustration element declares both, for example
 * `variants={{ rest: { opacity: 1 }, play: { opacity: [1, 1, 0, 0, 1, 1], transition: loop(6, times) } }}`.
 */
export const REST = "rest";
export const PLAY = "play";

/** DESIGN.md's one easing curve. */
export const SPRING = [0.32, 0.72, 0, 1] as const;

/** Returning to the final frame when the pointer leaves mid-story. */
export const SETTLE: Transition = { duration: 0.5, ease: SPRING };

/**
 * A story's loop: `duration` seconds, keyframes at `times` (0 to 1, the
 * canvas's keyframe percentages), the spring between each pair, forever.
 */
export function loop(duration: number, times: number[], delay = 0): Transition {
  // One curve per segment, not one for the loop: given a single curve,
  // motion's hardware-accelerated path (opacity, filter) bends the whole
  // loop's timeline with it, so those values drift out of step with the rest.
  const ease = times.slice(1).map(() => SPRING);
  return { duration, times, ease, repeat: Infinity, delay };
}

/** The variants of an element that holds still at `rest` and loops `play`. */
export function story(rest: TargetAndTransition, play: TargetAndTransition): Variants {
  return {
    [REST]: { ...rest, transition: SETTLE },
    [PLAY]: play,
  };
}
