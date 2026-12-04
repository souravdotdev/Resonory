"use client";

import { motion, steps } from "motion/react";
import { Search } from "lucide-react";
import { BlinkingCaret } from "./blinking-caret";
import { FeatureCard } from "./feature-card";
import { loop, story } from "./story";

/** The question's width while typed, as the canvas clips it. */
const TYPED = 250;

/**
 * The question is held, deleted a letter at a time, left empty, then typed
 * again over seven seconds.
 */
const typed = story(
  { maxWidth: TYPED },
  {
    maxWidth: [TYPED, TYPED, 0, 0, TYPED, TYPED],
    transition: {
      duration: 7,
      times: [0, 0.1, 0.26, 0.34, 0.62, 1],
      ease: ["linear", steps(32), "linear", steps(32), "linear"],
      repeat: Infinity,
    },
  },
);

/** "Search your saves" shows only while the field is empty. */
const placeholder = story(
  { opacity: 0 },
  { opacity: [0, 0, 1, 1, 0, 0], transition: loop(7, [0, 0.24, 0.27, 0.32, 0.35, 1]) },
);

/** A result fades and blurs out with the question, and eases back once it's typed. */
function hit(delay: number) {
  return story(
    { opacity: 1, y: 0, scale: 1, filter: "blur(0px)" },
    {
      opacity: [1, 1, 0, 0, 1, 1],
      y: [0, 0, 6, 6, 0, 0],
      scale: [1, 1, 0.98, 0.98, 1, 1],
      filter: [0, 0, 3, 3, 0, 0].map((px) => `blur(${px}px)`),
      transition: loop(7, [0, 0.1, 0.22, 0.62, 0.72, 1], delay),
    },
  );
}

const HIT_CLASS =
  "box-border flex flex-col gap-2 rounded-xl bg-surface-strong p-2.5 shadow-[0_16px_32px_-18px_rgb(0_0_0/0.9)]";

function HitText({ title, source }: { title: string; source: string }) {
  return (
    <span className="flex min-w-0 flex-col">
      <span className="text-xs leading-4 font-[550] tracking-[-0.01em] text-balance text-text-heading">
        {title}
      </span>
      <span className="mt-0.5 text-[11px] leading-4 text-text-secondary">{source}</span>
    </span>
  );
}

/** An article's chart: the forgetting curve, lifted by each review. */
function ForgettingCurve() {
  return (
    <svg
      className="block h-[76px] w-full rounded-lg"
      viewBox="0 0 140 76"
      preserveAspectRatio="xMidYMid slice"
    >
      <rect width="140" height="76" fill="#F3ECDF" />
      <g stroke="#E2D6C2" strokeWidth="0.6">
        <path d="M14 18H134M14 32H134M14 46H134M14 60H134" />
        <path d="M38 10V64M62 10V64M86 10V64M110 10V64" />
      </g>
      <path d="M14 10V64H134" fill="none" stroke="#B9A88E" strokeWidth="1" />
      <path
        d="M14 14C22 40 30 52 42 56S90 61 134 62"
        fill="none"
        stroke="#C9B9A0"
        strokeWidth="1.4"
        strokeDasharray="2 2.5"
      />
      <path
        d="M14 14C20 32 26 40 34 43L36 20C42 34 50 40 60 42L62 22C70 32 80 36 94 38L96 24C106 30 118 32 134 33"
        fill="none"
        stroke="#E4572E"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <g fill="#E4572E">
        <circle cx="35" cy="20" r="2.2" />
        <circle cx="61" cy="22" r="2.2" />
        <circle cx="95" cy="24" r="2.2" />
      </g>
    </svg>
  );
}

/** A video's frame: a sunset fading to paper on the right, with play and its length. */
function FadingVideo() {
  return (
    <span className="relative block h-[76px] overflow-hidden rounded-lg">
      <svg className="block size-full" viewBox="0 0 140 76" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="search-card-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FFC27A" />
            <stop offset="1" stopColor="#F0606A" />
          </linearGradient>
          <linearGradient id="search-card-fade" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0.35" stopColor="#EDE7DC" stopOpacity="0" />
            <stop offset="1" stopColor="#EDE7DC" stopOpacity="0.96" />
          </linearGradient>
        </defs>
        <rect width="140" height="76" fill="url(#search-card-sky)" />
        <circle cx="46" cy="30" r="10" fill="#FFF1C9" />
        <path d="M0 52L22 38L40 48L64 30L90 50L112 36L140 48V76H0Z" fill="#3B4A6B" />
        <path d="M0 62L26 52L50 60L78 48L104 58L140 50V76H0Z" fill="#1F2A3F" />
        <rect width="140" height="76" fill="url(#search-card-fade)" />
      </svg>
      <span className="absolute top-1/2 left-1/2 -mt-[13px] -ml-[13px] flex size-[26px] items-center justify-center rounded-full bg-canvas/72">
        <svg className="size-2.5" viewBox="0 0 24 24">
          <path d="M8 5v14l11-7z" fill="var(--color-text-heading)" />
        </svg>
      </span>
      <span className="absolute right-1.5 bottom-1.5 rounded bg-canvas px-[5px] text-[10px] leading-[15px] font-medium text-text-heading">
        12:40
      </span>
    </span>
  );
}

/**
 * A search field holding a question, and two saves that answer it though
 * their titles share none of its words. The story: the question is deleted,
 * the results fade, it is typed again and they return.
 */
function SearchIllustration() {
  return (
    <div className="relative h-[222px] w-full max-w-[340px]">
      {/* The search field */}
      <div className="absolute inset-x-0 top-0 box-border flex h-11 items-center gap-2.5 rounded-[14px] border border-control-border bg-[#232120] px-3.5 shadow-[inset_0_1px_0_rgb(255_255_255/0.04),0_24px_48px_-28px_rgb(0_0_0/0.8)]">
        <Search className="size-4 flex-none text-text-secondary" />
        <span className="relative flex h-5 min-w-0 flex-auto items-center">
          <motion.span
            variants={placeholder}
            className="absolute top-0 left-0 text-[13px] leading-5 whitespace-nowrap text-text-muted"
          >
            Search your saves
          </motion.span>
          <motion.span
            variants={typed}
            className="inline-block overflow-hidden text-[13px] leading-5 whitespace-nowrap text-text-heading motion-reduce:max-w-none!"
          >
            why can’t I remember what I read
          </motion.span>
          <BlinkingCaret className="ml-px h-4 flex-none" />
        </span>
      </div>

      {/* Matching saves */}
      <div className="absolute inset-x-0 top-14 grid grid-cols-2 gap-2.5">
        <motion.div variants={hit(0)} className={HIT_CLASS}>
          <ForgettingCurve />
          <HitText title="The forgetting curve, revisited" source="psyche.co · May" />
        </motion.div>
        <motion.div variants={hit(0.16)} className={HIT_CLASS}>
          <FadingVideo />
          <HitText title="How memory fades, explained" source="youtube.com · Aug" />
        </motion.div>
      </div>
    </div>
  );
}

export function SearchCard() {
  return (
    <FeatureCard
      layout="wide"
      title="Search by what it’s about"
      description="Find a save by its subject, even when you can’t recall a single word from it."
      illustration={<SearchIllustration />}
    />
  );
}
