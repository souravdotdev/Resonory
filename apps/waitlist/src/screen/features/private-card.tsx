"use client";

import Image from "next/image";
import { motion } from "motion/react";
import { Lock } from "lucide-react";
import { FeatureCard } from "./feature-card";
import { loop, story } from "./story";

/** Six saves in the library, each with its photo's focal point. */
const LIBRARY = [
  {
    title: "A slow week in Lofoten",
    meta: "kinfolk.com",
    photo: "library-lofoten",
    focus: "50% 50%",
  },
  {
    title: "How to take notes that stick",
    meta: "medium.com",
    photo: "library-notes",
    focus: "50% 50%",
  },
  {
    title: "A city after dark, in photos",
    meta: "vsco.co",
    photo: "library-rain-city",
    focus: "50% 60%",
  },
  {
    title: "Ten-minute weeknight salads",
    meta: "bonappetit.com",
    photo: "library-salad",
    focus: "50% 50%",
  },
  {
    title: "Books that changed how I read",
    meta: "substack.com",
    photo: "library-book",
    focus: "50% 55%",
  },
  {
    title: "Driving the Faroe Islands",
    meta: "cntraveler.com",
    photo: "library-faroe",
    focus: "50% 45%",
  },
];

/** Five seconds: faint, clearer from 10% to 35%, held to 60%, faint again by 85%. */
const CLEARER_TIMES = [0, 0.1, 0.35, 0.6, 0.85, 1];

const FAINT = { opacity: 0.14, filter: "blur(5px) saturate(0.6)", scale: 0.97 };
const CLEAR = { opacity: 0.45, filter: "blur(1.5px) saturate(0.8)", scale: 1 };

/** A save, at its faintest; the saves grow clearer one after another, 40ms apart. */
function save(index: number) {
  return story(FAINT, {
    opacity: [
      FAINT.opacity,
      FAINT.opacity,
      CLEAR.opacity,
      CLEAR.opacity,
      FAINT.opacity,
      FAINT.opacity,
    ],
    filter: [FAINT.filter, FAINT.filter, CLEAR.filter, CLEAR.filter, FAINT.filter, FAINT.filter],
    scale: [FAINT.scale, FAINT.scale, CLEAR.scale, CLEAR.scale, FAINT.scale, FAINT.scale],
    transition: loop(5, CLEARER_TIMES, index * 0.04),
  });
}

/** The pill settles 3px as the saves grow clearer, and lifts back. */
const pill = story({ y: -3 }, { y: [-3, -3, 0, 0, -3, -3], transition: loop(5, CLEARER_TIMES) });

/**
 * Six saves, faint and blurred, behind an "Only you can see your library"
 * pill. The story: the saves grow clearer for a moment, then fade back.
 */
function PrivateIllustration() {
  return (
    <div className="relative flex h-[284px] items-center justify-center">
      <div className="absolute inset-0 grid grid-cols-3 grid-rows-2 gap-2">
        {LIBRARY.map((item, index) => (
          <motion.div
            key={item.photo}
            variants={save(index)}
            className="box-border flex flex-col gap-2 rounded-xl bg-surface-strong p-2 shadow-[0_12px_24px_-14px_rgb(0_0_0/0.9)]"
          >
            <Image
              src={`/photos/${item.photo}.webp`}
              alt=""
              width={240}
              height={160}
              className="block h-14 w-full rounded-lg object-cover"
              style={{ objectPosition: item.focus }}
            />
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="text-[11px] leading-[15px] font-[550] text-text-heading">
                {item.title}
              </span>
              <span className="text-[10px] leading-[14px] text-text-secondary">{item.meta}</span>
            </span>
          </motion.div>
        ))}
      </div>
      <motion.div
        variants={pill}
        className="relative flex items-center gap-2 rounded-full border border-hairline bg-[#262422] px-3.5 py-2 text-[13px] leading-5 whitespace-nowrap text-text-heading shadow-[0_16px_32px_-12px_rgb(0_0_0/0.9)]"
      >
        <Lock className="size-3.5" strokeWidth={2} />
        Only you can see your library
      </motion.div>
    </div>
  );
}

export function PrivateCard() {
  return (
    <FeatureCard
      layout="small"
      title="Private to you"
      description="Your library is private to you. We never sell your saves or show them to anyone."
      illustration={<PrivateIllustration />}
    />
  );
}
