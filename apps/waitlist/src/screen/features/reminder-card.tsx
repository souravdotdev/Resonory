"use client";

import Image from "next/image";
import { motion } from "motion/react";
import { ChevronDown, ChevronLeft, ChevronRight, MousePointer2 } from "lucide-react";
import { LogoMark } from "@/brand/logo-mark";
import { cn } from "@/lib/utils";
import { FeatureCard } from "./feature-card";
import { loop, story } from "./story";

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

/** January 2027 starts on a Friday; weeks start on Monday. */
const LEADING_BLANKS = 4;
const DAYS_IN_JANUARY = 31;
const TODAY = 8;
const PICKED = 14;

/** The 14th: picked (Raised, a Control Border ring, Heading ink) or not. */
const PICKED_LOOK = {
  backgroundColor: "rgba(32, 31, 29, 1)",
  boxShadow: "inset 0 0 0 1px rgba(240, 240, 240, 0.36)",
  color: "rgba(252, 252, 252, 1)",
};
const UNPICKED_LOOK = {
  backgroundColor: "rgba(32, 31, 29, 0)",
  boxShadow: "inset 0 0 0 1px rgba(240, 240, 240, 0)",
  color: "rgba(240, 240, 240, 0.74)",
};

type Look = typeof PICKED_LOOK;

/** Picked, unpicked from 12% to 50%, picked again by 57%. */
const UNPICK_FRAMES = [
  PICKED_LOOK,
  PICKED_LOOK,
  UNPICKED_LOOK,
  UNPICKED_LOOK,
  PICKED_LOOK,
  PICKED_LOOK,
];
const frames = (key: keyof Look) => UNPICK_FRAMES.map((look) => look[key]);

/** The 14th is unpicked as the cursor leaves, then pressed and picked again. */
const pick = story(
  { ...PICKED_LOOK, scale: 1 },
  {
    backgroundColor: frames("backgroundColor"),
    boxShadow: frames("boxShadow"),
    color: frames("color"),
    scale: [1, 1, 0.86, 1, 1],
    transition: {
      default: loop(6, [0, 0.12, 0.18, 0.5, 0.57, 1]),
      // The press, as the cursor arrives.
      scale: loop(6, [0, 0.5, 0.53, 0.57, 1]),
    },
  },
);

/** The cursor drifts off the 14th and comes back to pick it. */
const cursor = story(
  { x: 0, y: 0, opacity: 1 },
  {
    x: [0, 0, 26, 26, 0, 0],
    y: [0, 0, 30, 30, 0, 0],
    opacity: [1, 1, 0, 0, 1, 1],
    transition: loop(6, [0, 0.1, 0.2, 0.32, 0.48, 1]),
  },
);

/** The save due that day sinks away and rises back once the 14th is picked. */
const due = story(
  { opacity: 1, y: 0, scale: 1 },
  {
    opacity: [1, 1, 0, 0, 1, 1],
    y: [0, 0, 12, 12, 0, 0],
    scale: [1, 1, 0.96, 0.96, 1, 1],
    transition: loop(6, [0, 0.1, 0.18, 0.6, 0.72, 1]),
  },
);

function Day({ day }: { day: number }) {
  const strong = day === TODAY || day === PICKED;
  const label = cn(
    "relative flex size-7 items-center justify-center rounded-full text-xs leading-4 tabular-nums",
    strong ? "font-[550] text-text-heading" : "text-text-body",
  );

  if (day !== PICKED) {
    return (
      <span className={label}>
        {day}
        {day === TODAY && (
          <span className="absolute bottom-[3px] left-1/2 -ml-[1.5px] size-[3px] rounded-full bg-text-heading" />
        )}
      </span>
    );
  }

  return (
    <>
      <motion.span variants={pick} className={label}>
        {day}
      </motion.span>
      <motion.span variants={cursor} className="absolute top-1/2 left-[55%] block">
        <MousePointer2
          className="size-4"
          fill="var(--color-text-heading)"
          stroke="var(--color-canvas)"
          strokeWidth={1.5}
        />
      </motion.span>
    </>
  );
}

/**
 * An open date picker on January 2027, today the 8th; the 14th is picked
 * with the cursor on it, and the save due that day sits below. The story:
 * the 14th is unpicked as the save sinks away, the cursor comes back and
 * picks it, and the save rises again.
 */
function ReminderIllustration() {
  return (
    <div className="relative flex h-[284px] justify-center">
      <div className="box-border h-fit w-full max-w-[300px] rounded-[14px] border border-hairline bg-canvas p-3 shadow-[0_24px_48px_-28px_rgb(0_0_0/0.9)]">
        <div className="mb-2 flex items-center justify-between">
          <span className="flex items-center gap-0.5">
            <span className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[13px] leading-[18px] font-[550] text-text-heading">
              January
              <ChevronDown className="size-3 text-text-secondary" strokeWidth={2} />
            </span>
            <span className="px-1.5 py-1 text-[13px] leading-[18px] font-medium text-text-secondary tabular-nums">
              2027
            </span>
          </span>
          <span className="flex gap-0.5">
            <span className="flex size-7 items-center justify-center rounded-full">
              <ChevronLeft className="size-3.5 text-text-secondary" strokeWidth={2} />
            </span>
            <span className="flex size-7 items-center justify-center rounded-full">
              <ChevronRight className="size-3.5 text-text-secondary" strokeWidth={2} />
            </span>
          </span>
        </div>
        <div className="grid grid-cols-7">
          {WEEKDAYS.map((weekday) => (
            <span
              key={weekday}
              className="flex h-6 items-center justify-center text-[11px] leading-4 font-medium text-text-muted"
            >
              {weekday}
            </span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-y-1">
          {Array.from({ length: LEADING_BLANKS }, (_, blank) => (
            <span key={`blank-${blank}`} className="h-[30px]" />
          ))}
          {Array.from({ length: DAYS_IN_JANUARY }, (_, index) => (
            <span key={index + 1} className="relative flex h-[30px] items-center justify-center">
              <Day day={index + 1} />
            </span>
          ))}
        </div>
      </div>

      {/* On the day: the save comes back. */}
      <motion.div
        variants={due}
        className="absolute bottom-0 left-1/2 -ml-[132px] box-border flex w-[264px] flex-col gap-2 rounded-xl bg-surface-strong p-3 shadow-[0_20px_40px_-14px_rgb(0_0_0/0.85)]"
      >
        <span className="flex items-center gap-1.5 text-[11px] leading-4 font-medium text-text-secondary">
          <LogoMark className="h-[7px] w-3" />
          Thursday, January 14
        </span>
        <span className="flex items-center gap-3">
          <Image
            src="/photos/reminder-spruce.webp"
            alt=""
            width={40}
            height={40}
            className="block size-10 flex-none rounded-lg object-cover"
          />
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="text-[13px] leading-[18px] font-[550] tracking-[-0.015em] text-text-heading">
              A beginner’s guide to spring planting
            </span>
            <span className="text-[11px] leading-4 text-text-secondary">
              Back today, as you asked
            </span>
          </span>
        </span>
      </motion.div>
    </div>
  );
}

export function ReminderCard() {
  return (
    <FeatureCard
      layout="small"
      title="Bring it back on a date"
      description="Pick a moment, and a saved item returns when you said it should."
      illustration={<ReminderIllustration />}
    />
  );
}
