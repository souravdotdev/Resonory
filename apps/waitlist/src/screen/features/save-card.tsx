"use client";

import Image from "next/image";
import { motion } from "motion/react";
import { Check, ChevronLeft, ChevronRight, Lock, MousePointer2, Plus } from "lucide-react";
import { LogoMark } from "@/brand/logo-mark";
import { FeatureCard } from "./feature-card";
import { loop, story } from "./story";
import { WindowDots } from "./window-dots";

/** The cursor drifts off the button and comes back to it. */
const cursor = story(
  { x: 0, y: 0, opacity: 1 },
  {
    x: [0, 0, 18, 18, 0, 0],
    y: [0, 0, 22, 22, 0, 0],
    opacity: [1, 1, 0.85, 0.85, 1, 1],
    transition: loop(5, [0, 0.1, 0.22, 0.4, 0.56, 1]),
  },
);

/** The extension button, pressed when the cursor is back on it. */
const button = story(
  { scale: 1 },
  { scale: [1, 1, 0.86, 1, 1], transition: loop(5, [0, 0.58, 0.62, 0.68, 1]) },
);

/** The "Saved" popup closes as the cursor leaves and opens after the click. */
const popup = story(
  { opacity: 1, y: 0, scale: 1 },
  {
    opacity: [1, 1, 0, 0, 1, 1],
    y: [0, 0, -4, -4, 0, 0],
    scale: [1, 1, 0.96, 0.96, 1, 1],
    transition: loop(5, [0, 0.1, 0.18, 0.66, 0.76, 1]),
  },
);

/**
 * A browser on an essay, with tabs and the Resonory extension button in the
 * toolbar; the cursor rests on the button and its "Saved" popup is open.
 * The story: the cursor drifts off, comes back and clicks, and the popup
 * opens again.
 */
function SaveIllustration() {
  return (
    <div className="flex min-h-[184px] w-full items-center justify-center">
      <div className="relative w-full max-w-[320px]">
        <div className="overflow-hidden rounded-[14px] border border-hairline bg-[#232120] shadow-[0_24px_48px_-24px_rgb(0_0_0/0.9)]">
          {/* Tab strip */}
          <div className="flex h-9 items-end gap-2.5 bg-[#1a1918] px-2.5">
            <WindowDots className="self-center" />
            <span className="flex h-7 min-w-0 flex-[0_1_150px] items-center gap-1.5 rounded-t-lg bg-[#262422] px-2.5">
              <span className="size-3 flex-none rounded-[3px] bg-[linear-gradient(135deg,#ff8a3d_0%,#e8435a_100%)]" />
              <span className="truncate text-xs leading-4 font-[550] text-text-heading">
                Why we forget
              </span>
            </span>
            <span className="flex h-7 min-w-0 flex-[0_1_96px] items-center gap-1.5 px-1">
              <span className="size-3 flex-none rounded-[3px] bg-[linear-gradient(135deg,#4fc3f7_0%,#2e7bd6_100%)]" />
              <span className="truncate text-xs leading-4 text-text-secondary">Calendar</span>
            </span>
            <Plus className="size-3.5 flex-none self-center text-text-secondary" />
          </div>

          {/* Toolbar, with the extension */}
          <div className="flex h-9 items-center gap-2 border-b border-hairline bg-[#262422] px-2.5">
            <ChevronLeft className="size-3.5 flex-none text-text-secondary" />
            <ChevronRight className="size-3.5 flex-none text-text-faint" />
            <span className="flex h-6 min-w-0 flex-auto items-center gap-1.5 rounded-full bg-surface-card px-2.5">
              <Lock className="size-[11px] flex-none text-text-secondary" strokeWidth={2.25} />
              <span className="truncate text-[11px] leading-4 text-text-secondary">
                theatlantic.com/ideas/why-we-forget
              </span>
            </span>
            <motion.span
              variants={button}
              className="flex h-6 w-[30px] flex-none items-center justify-center rounded-md bg-[#33302d]"
            >
              <LogoMark className="h-[9px] w-4" />
            </motion.span>
          </div>

          {/* The page */}
          <div className="flex items-center gap-3 bg-[#262422] px-3.5 pt-3 pb-3.5">
            <Image
              src="/photos/save-laptop-notebook.webp"
              alt=""
              width={72}
              height={56}
              className="block h-14 w-[72px] flex-none rounded-lg object-cover"
            />
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="text-sm leading-5 font-[550] tracking-[-0.015em] text-text-heading">
                Why we forget almost everything we read
              </span>
              <span className="text-xs leading-[18px] text-text-secondary">
                Essay · 14 min read
              </span>
            </span>
          </div>
        </div>

        <motion.span variants={cursor} className="absolute top-[50px] right-2 block">
          <MousePointer2
            className="size-[18px]"
            fill="var(--color-text-heading)"
            stroke="var(--color-canvas)"
            strokeWidth={1.5}
          />
        </motion.span>

        <motion.div
          variants={popup}
          className="absolute top-[68px] right-0.5 box-border flex origin-[90%_0] flex-col rounded-[14px] border border-white/10 bg-canvas px-3 py-2.5 shadow-[0_20px_40px_-16px_rgb(0_0_0/0.95)]"
        >
          <span className="absolute -top-1.5 right-[17px] size-2.5 rotate-45 border-t border-l border-white/10 bg-canvas" />
          <span className="flex items-center justify-between gap-5 whitespace-nowrap">
            <span className="flex items-center gap-1.5 text-xs leading-4 font-[550] text-text-heading">
              <LogoMark className="h-2 w-3.5" />
              Resonory
            </span>
            <span className="flex items-center gap-1 text-xs leading-4 font-medium text-success">
              <Check className="size-3" strokeWidth={2.5} />
              Saved
            </span>
          </span>
        </motion.div>
      </div>
    </div>
  );
}

export function SaveCard() {
  return (
    <FeatureCard
      layout="wide"
      title="Save any page in one click"
      description="The Chrome extension keeps the page you’re on, even ones behind a login."
      illustration={<SaveIllustration />}
    />
  );
}
