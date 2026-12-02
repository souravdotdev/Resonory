"use client";

import Image from "next/image";
import { motion, steps } from "motion/react";
import { ChevronLeft, Plus, Search } from "lucide-react";
import { LogoMark } from "@/brand/logo-mark";
import { BlinkingCaret } from "./blinking-caret";
import { FeatureCard } from "./feature-card";
import { loop, story } from "./story";
import { WindowDots } from "./window-dots";

/** The search's width while typed, as the canvas clips it. */
const TYPED = 160;

/**
 * The search is held, deleted a letter at a time, left empty in a new tab,
 * then typed again over eight seconds.
 */
const typed = story(
  { maxWidth: TYPED },
  {
    maxWidth: [TYPED, TYPED, 0, 0, TYPED, TYPED],
    transition: {
      duration: 8,
      times: [0, 0.1, 0.14, 0.22, 0.44, 1],
      ease: ["linear", steps(22), "linear", steps(22), "linear"],
      repeat: Infinity,
    },
  },
);

/** "Search or enter website" shows only while the field is empty. */
const placeholder = story(
  { opacity: 0 },
  { opacity: [0, 0, 1, 1, 0, 0], transition: loop(8, [0, 0.13, 0.15, 0.21, 0.23, 1]) },
);

/** The new tab's favourites, while the search is retyped. */
const newTab = story(
  { opacity: 0 },
  { opacity: [0, 0, 1, 1, 0, 0], transition: loop(8, [0, 0.12, 0.16, 0.46, 0.5, 1]) },
);

/** The article leaves for the new tab and opens again from the search. */
const article = story(
  { opacity: 1, y: 0 },
  {
    opacity: [1, 1, 0, 0, 1, 1],
    y: [0, 0, 6, 6, 0, 0],
    transition: loop(8, [0, 0.1, 0.14, 0.48, 0.54, 1]),
  },
);

/** The Cue tucks into the corner, and arrives again once the article is read. */
const cue = story(
  { opacity: 1, x: 0, y: 0, scale: 1 },
  {
    opacity: [1, 1, 0, 0, 1, 1],
    x: [0, 0, 10, 10, 0, 0],
    y: [0, 0, -10, -10, 0, 0],
    scale: [1, 1, 0.94, 0.94, 1, 1],
    transition: loop(8, [0, 0.08, 0.12, 0.6, 0.7, 1]),
  },
);

/** The new tab's favourites; Medium's black mark is turned white for the dark page. */
const FAVOURITES = [
  { name: "YouTube", src: "/icons/youtube.svg", width: 24, height: 17 },
  { name: "Reddit", src: "/icons/reddit.svg", width: 22, height: 22 },
  { name: "Medium", src: "/icons/medium.svg", width: 24, height: 14, className: "invert" },
  { name: "Notion", src: "/icons/notion.svg", width: 20, height: 21 },
];

/**
 * A browser window on an article you searched for, and the Cue in its
 * top-right corner: "You saved this 4 months ago". The story: a new tab
 * opens, the search is typed, the article opens and the Cue arrives.
 */
function CueIllustration() {
  return (
    <div className="relative h-[204px] overflow-hidden rounded-xl border border-hairline bg-[#232120] shadow-[0_24px_48px_-24px_rgb(0_0_0/0.9)]">
      {/* Toolbar: one row, the address field in the middle */}
      <div className="flex h-[38px] items-center gap-2 border-b border-hairline bg-[#262422] px-2.5">
        <WindowDots />
        <ChevronLeft className="size-[13px] flex-none text-text-secondary" />
        <span className="flex h-6 min-w-0 flex-auto items-center gap-1.5 rounded-[7px] bg-surface-card px-2.5">
          <Search className="size-[11px] flex-none text-text-secondary" strokeWidth={2.25} />
          <span className="relative flex h-4 min-w-0 items-center">
            <motion.span
              variants={placeholder}
              className="absolute top-0 left-0 text-[11px] leading-4 whitespace-nowrap text-text-muted"
            >
              Search or enter website
            </motion.span>
            <motion.span
              variants={typed}
              className="inline-block overflow-hidden text-[11px] leading-4 whitespace-nowrap text-text-heading motion-reduce:max-w-none!"
            >
              does sleep help memory
            </motion.span>
            <BlinkingCaret className="ml-px h-3 flex-none" />
          </span>
        </span>
        <Plus className="size-[13px] flex-none text-text-secondary" />
      </div>

      {/* The page: a new tab first, then the article */}
      <div className="absolute inset-x-0 top-[39px] bottom-0 bg-surface-soft">
        <motion.div
          variants={newTab}
          className="absolute inset-0 flex flex-col items-center justify-center gap-2.5"
        >
          <span className="text-[11px] leading-4 font-[550] text-text-secondary">Favourites</span>
          <span className="flex gap-3.5">
            {FAVOURITES.map((site) => (
              <span key={site.name} className="flex flex-col items-center gap-[5px]">
                <span className="box-border flex size-10 items-center justify-center rounded-[10px] border border-hairline bg-surface-strong">
                  <Image
                    src={site.src}
                    alt=""
                    width={site.width}
                    height={site.height}
                    className={site.className}
                  />
                </span>
                <span className="text-[10px] leading-[14px] text-text-secondary">{site.name}</span>
              </span>
            ))}
          </span>
        </motion.div>
        <motion.div
          variants={article}
          className="absolute inset-0 box-border flex flex-col gap-1.5 px-4 py-3"
        >
          <span className="text-[10px] leading-[14px] font-[550] text-text-secondary">
            Sleep Notes
          </span>
          <span className="text-[15px] leading-[19px] font-semibold tracking-[-0.01em] text-text-heading">
            Does sleep help you remember?
          </span>
          <span className="text-[11px] leading-4 text-text-body">
            During deep sleep the brain replays the day, keeping what mattered and letting the rest
            go. That’s why a night’s rest can make a hard idea suddenly click.
          </span>
        </motion.div>
      </div>

      {/* The Cue */}
      <motion.div
        variants={cue}
        className="absolute top-12 right-2 box-border flex w-[214px] origin-top-right items-center gap-2 rounded-xl bg-surface-strong p-2 shadow-[0_16px_32px_-14px_rgb(0_0_0/0.8)]"
      >
        <Image
          src="/photos/cue-night-sky.webp"
          alt=""
          width={30}
          height={30}
          className="block size-[30px] flex-none rounded-[7px] object-cover object-[50%_70%]"
        />
        <span className="flex min-w-0 flex-col">
          <span className="flex items-center gap-[5px] text-[10px] leading-[14px] font-[550] whitespace-nowrap text-text-heading">
            <LogoMark className="h-[7px] w-3 flex-none" />
            You saved this 4 months ago
          </span>
          <span className="truncate text-[9px] leading-[13px] text-text-secondary">
            Why we dream, and what it fixes
          </span>
        </span>
      </motion.div>
    </div>
  );
}

export function CueCard() {
  return (
    <FeatureCard
      layout="small"
      title="A nudge while you browse"
      description="Read or search about a topic, and Resonory notifies you about what you’ve already saved related to it."
      illustration={<CueIllustration />}
    />
  );
}
