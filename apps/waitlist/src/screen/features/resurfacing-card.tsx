"use client";

import Image from "next/image";
import { motion } from "motion/react";
import { ChevronUp } from "lucide-react";
import type { ReactNode } from "react";
import { LogoMark } from "@/brand/logo-mark";
import { cn } from "@/lib/utils";
import { BlinkingCaret } from "./blinking-caret";
import { FeatureCard } from "./feature-card";
import { loop, story } from "./story";
import { WindowDots } from "./window-dots";

/** The draft and the save trade places over six seconds, then trade back. */
const SWAP_TIMES = [0, 0.12, 0.3, 0.62, 0.8, 1];
const SWAP = loop(6, SWAP_TIMES);

/*
 * The windows trade places through `--z`, which their class reads as the
 * z-index: motion jumps a z-index straight to its last keyframe but eases a
 * CSS variable, and calc() rounds it to a whole layer, so the swap lands
 * midway through the move, as the canvas's CSS animation does.
 */

/** The draft, behind the save it called back. */
const draft = story(
  { "--z": 2, y: -28, scale: 0.92, filter: "brightness(0.7)" },
  {
    "--z": [2, 2, 3, 3, 2, 2],
    y: [-28, -28, 0, 0, -28, -28],
    scale: [0.92, 0.92, 1, 1, 0.92, 0.92],
    filter: [0.7, 0.7, 1, 1, 0.7, 0.7].map((b) => `brightness(${b})`),
    transition: SWAP,
  },
);

/** The save that came back, in front. */
const save = story(
  { "--z": 3, y: 0, scale: 1, filter: "brightness(1)" },
  {
    "--z": [3, 3, 2, 2, 3, 3],
    y: [0, 0, -28, -28, 0, 0],
    scale: [1, 1, 0.92, 0.92, 1, 1],
    filter: [1, 1, 0.75, 0.75, 1, 1].map((b) => `brightness(${b})`),
    transition: SWAP,
  },
);

/** "Fits your draft" leaves as the draft comes forward and returns with the save. */
const fits = story(
  { opacity: 1, y: 0 },
  {
    opacity: [1, 1, 0, 0, 1, 1],
    y: [0, 0, -4, -4, 0, 0],
    transition: loop(6, [0, 0.12, 0.2, 0.74, 0.86, 1]),
  },
);

const WINDOW_CLASS =
  "absolute z-[calc(var(--z))] inset-x-0 top-16 box-border flex h-[200px] origin-top flex-col overflow-hidden rounded-[14px] border border-hairline bg-[#232120] shadow-[0_24px_48px_-24px_rgb(0_0_0/0.9)]";

const CHIP_BASE_CLASS =
  "rounded-[7px] bg-[#33302d] px-2.5 py-[3px] text-xs leading-4 font-[550] text-text-heading";
const CHIP_CLASS = cn(CHIP_BASE_CLASS, "border border-white/8");

function TitleBar({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-10 flex-none items-center gap-3 border-b border-hairline bg-[#262422] px-3">
      <WindowDots />
      {children}
    </div>
  );
}

/**
 * Three app windows stacked: an older save at the back, the draft you are
 * writing, and in front the save that fits it, tagged "Fits your draft".
 * The story: the draft steps forward, then back again as the save returns.
 */
function ResurfacingIllustration() {
  return (
    <div className="relative h-[272px] w-full max-w-[400px]">
      {/* An older save, deepest in the pile. It never moves. */}
      <div
        className={WINDOW_CLASS}
        style={{
          zIndex: 1,
          transform: "translateY(-48px) scale(0.84)",
          filter: "brightness(0.45)",
        }}
      >
        <TitleBar>
          <span className={CHIP_BASE_CLASS}>Watch later</span>
        </TitleBar>
        <div className="h-full bg-[linear-gradient(135deg,#1fa2a6_0%,#9be15d_100%)]" />
      </div>

      {/* The save that comes back. */}
      <motion.div variants={save} className={WINDOW_CLASS}>
        <TitleBar>
          <span className={cn(CHIP_CLASS, "flex items-center gap-1.5")}>
            <LogoMark className="h-2 w-3.5" />
            Came back
          </span>
          <span className="text-xs leading-4 text-text-secondary">Notes</span>
        </TitleBar>
        <div className="relative h-[92px] flex-none overflow-hidden bg-surface-strong">
          <Image
            src="/photos/resurfacing-latte.webp"
            alt=""
            fill
            sizes="400px"
            className="object-cover object-[50%_40%]"
          />
          <motion.span
            variants={fits}
            className="absolute top-2.5 right-2.5 rounded-full bg-canvas px-2 py-[3px] text-[11px] leading-4 font-medium text-text-heading"
          >
            Fits your draft
          </motion.span>
        </div>
        <div className="flex flex-col gap-0.5 px-3.5 py-2.5">
          <span className="text-sm leading-5 font-[550] tracking-[-0.015em] text-text-heading">
            The tiny cues that run your day
          </span>
          <span className="text-[11px] leading-4 text-text-secondary">
            nautil.us · saved in March
          </span>
        </div>
      </motion.div>

      {/* What you are working on now. */}
      <motion.div variants={draft} className={WINDOW_CLASS}>
        <TitleBar>
          <span className={CHIP_CLASS}>Draft</span>
          <span className="text-xs leading-4 text-text-secondary">Outline</span>
          <ChevronUp className="ml-auto size-3.5 text-text-secondary" />
        </TitleBar>
        <div className="flex flex-auto flex-col gap-2 px-4 py-3.5">
          <span className="text-[15px] leading-[22px] font-[550] tracking-[-0.015em] text-text-heading">
            Why habits stick
          </span>
          <span className="text-[13px] leading-5 text-text-body">
            Most habits hang on a cue you already have: the kettle, the commute,{" "}
            <span className="rounded-[3px] bg-[#febc2e]/28 px-[3px] text-text-heading">
              the first coffee
            </span>
            . The hard part is noticing which one
            <BlinkingCaret className="ml-0.5 h-3.5 align-[-2px]" />
          </span>
          <span className="mt-auto text-[11px] leading-4 text-text-secondary">
            draft · edited just now
          </span>
        </div>
      </motion.div>
    </div>
  );
}

export function ResurfacingCard() {
  return (
    <FeatureCard
      layout="large"
      title="Your saves come back on their own"
      description="When something you saved fits what you’re doing now, Resonory brings it back. You don’t have to remember it exists."
      illustration={<ResurfacingIllustration />}
    />
  );
}
