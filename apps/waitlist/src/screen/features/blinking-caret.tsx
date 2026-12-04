"use client";

import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/motion/reduced-motion";

/**
 * A text caret blinking once a second, as the canvas draws it in a draft or
 * a search field. It blinks at rest too; under reduced motion it holds still.
 * Size and place it with `className`.
 */
export function BlinkingCaret({ className }: { className?: string }) {
  const still = useReducedMotion();
  return (
    <motion.span
      className={cn("inline-block w-px bg-text-heading", className)}
      animate={still ? { opacity: 1 } : { opacity: [1, 1, 0, 0] }}
      transition={
        still
          ? { duration: 0 }
          : { duration: 1, times: [0, 0.5, 0.5, 1], ease: "linear", repeat: Infinity }
      }
    />
  );
}
