"use client";

import { motion } from "motion/react";
import { type PointerEvent, type ReactNode, useId, useState } from "react";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/motion/card";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/motion/reduced-motion";
import { rise } from "@/motion/reveal";
import { PLAY, REST } from "./story";

/**
 * The three card shapes on the bento grid:
 *
 * - `large`: the illustration over the text; spans half the grid and two
 *   rows from 1024px, both columns from 640px.
 * - `wide`: the text beside the illustration, wrapping under it when the
 *   card is narrow; half the grid from 1024px.
 * - `small`: the illustration over the text, pinned to the card's foot; a
 *   third of the grid from 1024px.
 */
/** The card, able to take the grid's reveal from `FeaturesSection`. */
const MotionCard = motion.create(Card);

/** How far a card rises as the grid scrolls into view. */
const CARD_RISE = rise(24);

export type FeatureCardLayout = "large" | "wide" | "small";

const CARD_CLASS: Record<FeatureCardLayout, string> = {
  large: "flex-col gap-6 min-h-[360px] sm:col-span-2 lg:col-span-3 lg:row-span-2 lg:min-h-0",
  wide: "flex-row flex-wrap gap-6 lg:col-span-3",
  small: "flex-col gap-4 lg:col-span-2",
};

const ILLUSTRATION_CLASS: Record<FeatureCardLayout, string> = {
  large: "flex min-h-[272px] grow items-center justify-center",
  wide: "flex flex-[1_1_260px] items-center justify-center",
  small: "",
};

const TEXT_CLASS: Record<FeatureCardLayout, string> = {
  large: "",
  wide: "flex flex-[1_1_200px] flex-col justify-end",
  small: "mt-auto",
};

const DESCRIPTION_CLASS: Record<FeatureCardLayout, string> = {
  large: "max-w-[40ch]",
  wide: "max-w-[46ch]",
  small: "text-pretty",
};

export interface FeatureCardProps {
  layout: FeatureCardLayout;
  title: string;
  description: string;
  /**
   * The card's illustration, drawn at its final frame. Its `motion`
   * elements declare `rest` and `play` variants (see `./story`); the card
   * plays them while a mouse is over it. Hidden from assistive tech.
   */
  illustration: ReactNode;
}

/**
 * One feature on the bento grid, on beUI's Card: Card surface, hairline
 * edge, 12px radius, 24px padding. It lifts 2px and steps to Raised on
 * hover, and its illustration loops its story while hovered. Under reduced
 * motion the illustration stays on its final frame. It rises into place with
 * the rest of the grid (`FeaturesSection`) as the grid scrolls into view.
 */
export function FeatureCard({ layout, title, description, illustration }: FeatureCardProps) {
  const titleId = useId();
  const still = useReducedMotion();
  const [hovered, setHovered] = useState(false);

  // A touch has no hover: a tap would start a story nothing ever stops.
  const enter = (event: PointerEvent) => {
    if (event.pointerType !== "touch") setHovered(true);
  };

  const art = (
    <motion.div
      aria-hidden="true"
      initial={false}
      animate={hovered && !still ? PLAY : REST}
      className={ILLUSTRATION_CLASS[layout]}
    >
      {illustration}
    </motion.div>
  );

  return (
    <MotionCard
      variants={CARD_RISE}
      role="article"
      aria-labelledby={titleId}
      onPointerEnter={enter}
      onPointerLeave={() => setHovered(false)}
      className={cn(
        "overflow-hidden rounded-xl border-hairline bg-surface-card p-6",
        "transition-[translate,background-color] duration-[280ms] ease-spring",
        "hover:-translate-y-0.5 hover:bg-surface-strong motion-reduce:hover:translate-y-0",
        CARD_CLASS[layout],
      )}
    >
      {layout !== "wide" && art}
      <CardHeader className={cn("gap-2 px-0", TEXT_CLASS[layout])}>
        <CardTitle
          as="h3"
          id={titleId}
          className="text-xl leading-[26px] font-[525] text-text-heading"
        >
          {title}
        </CardTitle>
        <CardDescription
          className={cn("text-[15px] leading-6 text-text-secondary", DESCRIPTION_CLASS[layout])}
        >
          {description}
        </CardDescription>
      </CardHeader>
      {layout === "wide" && art}
    </MotionCard>
  );
}
