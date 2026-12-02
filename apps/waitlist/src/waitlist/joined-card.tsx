"use client";

import { Check } from "lucide-react";
import { motion } from "motion/react";
import { LogoMark } from "@/brand/logo-mark";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/motion/reduced-motion";
import { SPRING } from "@/motion/spring";

/**
 * What a form turns into once the visitor has joined: a panel the field's
 * shape and size (Card fill, 14px radius) holding the logo mark on a Raised
 * tile, a Green check that pops onto its corner, the confirmation and the
 * promise. It arrives over 600ms on the spring and the check lands just after;
 * under reduced motion it simply rests in place. No glow: a joined form is a
 * confirmation, not a save coming back.
 */
export function JoinedCard({ className }: { className?: string }) {
  const still = useReducedMotion();

  return (
    <motion.div
      role="status"
      initial={still ? false : { opacity: 0, y: 8, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.6, ease: SPRING }}
      className={cn(
        "flex min-h-[54px] w-full items-center gap-3 rounded-[14px] border border-hairline bg-surface-card py-2 pr-4 pl-2 text-left shadow-[0_16px_32px_-18px_rgb(0_0_0/0.9)]",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="relative grid size-10 shrink-0 place-items-center rounded-[10px] bg-surface-strong"
      >
        <LogoMark className="h-auto w-[22px]" />
        <motion.span
          initial={still ? false : { opacity: 0, scale: 0.4 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.35, ease: SPRING }}
          className="absolute -right-1.5 -bottom-1.5 grid size-[18px] place-items-center rounded-full border-2 border-surface-card bg-success text-canvas"
        >
          <Check className="size-2.5" strokeWidth={3.5} />
        </motion.span>
      </span>
      <motion.p
        initial={still ? false : { opacity: 0, x: -4 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.6, delay: 0.15, ease: SPRING }}
        className="min-w-0"
      >
        <strong className="block text-sm leading-5 font-[550] tracking-[-0.015em] text-text-heading">
          You&rsquo;re on the list.
        </strong>{" "}
        <span className="block text-[13px] leading-5 text-pretty text-text-secondary">
          Check your inbox. We&rsquo;ll email you once more when early access opens.
        </span>
      </motion.p>
    </motion.div>
  );
}
