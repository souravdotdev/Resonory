"use client";

import { motion } from "motion/react";
import { rise, stagger, useReveal } from "@/motion/reveal";
import { WaitlistForm } from "@/waitlist/waitlist-form";
import { FinePrint, Lead } from "./copy";
import { ForgottenSave } from "./forgotten-save";

const MotionLead = motion.create(Lead);
const MotionFinePrint = motion.create(FinePrint);

/**
 * The words arrive first, one after another, while the forgotten save is
 * still rising in grey beneath its own slower timing: the page is readable
 * within a second, and the save coming back stays the moment it lands on.
 */
const HERO = stagger(undefined, 0.1);
const PART = rise(16);

/**
 * The hero: the forgotten save, the headline, the paragraph, a signup form
 * and the privacy line. On load the headline, the paragraph, the form and
 * the privacy line rise into place one after another; the forgotten save
 * plays its own rise. Under reduced motion everything is already in place.
 */
export function Hero() {
  const { key, ...reveal } = useReveal("hero", { onLoad: true });

  return (
    <motion.div
      key={key}
      {...reveal}
      variants={HERO}
      className="flex w-full max-w-[640px] flex-col items-center text-center"
    >
      <ForgottenSave />
      <motion.h1
        variants={PART}
        className="text-[clamp(36px,4.4vw,60px)] leading-[1.06] font-[525] tracking-[-0.01em] text-balance text-text-heading"
      >
        Everything you save online, back when you need it
      </motion.h1>
      <MotionLead variants={PART} className="mt-5 max-w-[30em]">
        Resonory keeps the articles, posts and videos you save, then hands them back while you
        browse or work on something related. No folders, no searching.
      </MotionLead>
      <motion.div variants={PART} className="mt-10 flex w-full justify-center">
        <WaitlistForm />
      </motion.div>
      <MotionFinePrint variants={PART} className="max-w-[28em]">
        Your library is <span className="font-medium text-text-heading">private to you</span>. We
        never sell your saves or show them to anyone.
      </MotionFinePrint>
    </motion.div>
  );
}
