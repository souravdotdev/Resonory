"use client";

import { motion } from "motion/react";
import { rise, stagger, useReveal } from "@/motion/reveal";
import { Lead } from "../copy";
import { CueCard } from "./cue-card";
import { PrivateCard } from "./private-card";
import { ReminderCard } from "./reminder-card";
import { ResurfacingCard } from "./resurfacing-card";
import { SaveCard } from "./save-card";
import { SearchCard } from "./search-card";

const MotionLead = motion.create(Lead);

/** The heading, then its intro, rising as the heading scrolls into view. */
const HEADER = stagger();
const HEADER_PART = rise(16);
/** The cards, in reading order, as the grid scrolls into view. */
const GRID = stagger();

/**
 * "What Resonory does with your saves": the heading, the intro and the
 * bento grid of six feature cards. Six columns from 1024px (the large card
 * spans two rows), two from 640px, one on phones.
 *
 * Each card is its own file: a FeatureCard with its copy and its
 * illustration, so a card is built or changed without touching the others.
 *
 * As it scrolls into view the heading and the intro rise into place, then
 * the cards follow one after another in reading order, each section once.
 */
export function FeaturesSection() {
  const { key: headerKey, ...headerReveal } = useReveal("features-header");
  const { key: gridKey, ...gridReveal } = useReveal("features-grid");

  return (
    <section aria-labelledby="features" className="px-[clamp(20px,5.56vw,80px)] pt-36 pb-24">
      <div className="mx-auto max-w-[1280px]">
        <motion.div
          key={headerKey}
          {...headerReveal}
          variants={HEADER}
          className="mx-auto mb-12 max-w-[640px] text-center"
        >
          <motion.h2
            variants={HEADER_PART}
            id="features"
            className="text-[32px] leading-[38px] font-[525] tracking-[-0.005em] text-balance text-text-heading"
          >
            What Resonory does with your saves
          </motion.h2>
          <MotionLead variants={HEADER_PART} className="mt-3">
            You keep saving the way you do now. Resonory{" "}
            <span className="font-medium text-text-heading">does the remembering</span>.
          </MotionLead>
        </motion.div>

        <motion.div
          key={gridKey}
          {...gridReveal}
          variants={GRID}
          className="grid auto-rows-[minmax(232px,auto)] grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-6"
        >
          <ResurfacingCard />
          <SaveCard />
          <SearchCard />
          <CueCard />
          <ReminderCard />
          <PrivateCard />
        </motion.div>
      </div>
    </section>
  );
}
