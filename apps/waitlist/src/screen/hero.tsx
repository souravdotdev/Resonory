import { WaitlistForm } from "@/waitlist/waitlist-form";
import { FinePrint, Lead } from "./copy";
import { ForgottenSave } from "./forgotten-save";
import { HERO_HEADLINE } from "./hero-copy";

/**
 * The words arrive first, 100ms after load and 60ms apart, while the
 * forgotten save is still rising in grey beneath its own slower timing: the
 * page is readable within a second, and the save coming back stays the
 * moment it lands on. `animate-hero-rise` is globals.css's keyframe.
 */
const PART = [
  "animate-hero-rise [animation-delay:100ms]",
  "animate-hero-rise [animation-delay:160ms]",
  "animate-hero-rise [animation-delay:220ms]",
  "animate-hero-rise [animation-delay:280ms]",
] as const;

/**
 * The hero: the forgotten save, the headline, the paragraph, a signup form
 * and the privacy line. On load the headline, the paragraph, the form and
 * the privacy line rise into place one after another; the forgotten save
 * plays its own rise. They rise in CSS, so the server's HTML has them
 * visible: without JavaScript they are simply there. Under reduced motion
 * everything is already in place.
 */
export function Hero() {
  return (
    <div className="flex w-full max-w-[640px] flex-col items-center text-center">
      <ForgottenSave />
      <h1
        className={`${PART[0]} text-[clamp(36px,4.4vw,60px)] leading-[1.06] font-[525] tracking-[-0.01em] text-balance text-text-heading`}
      >
        {HERO_HEADLINE}
      </h1>
      <Lead className={`${PART[1]} mt-5 max-w-[30em]`}>
        Resonory keeps the articles, posts and videos you save, then hands them back while you
        browse or work on something related. No folders, no searching.
      </Lead>
      <div className={`${PART[2]} mt-10 flex w-full justify-center`}>
        <WaitlistForm />
      </div>
      <FinePrint className={`${PART[3]} max-w-[28em]`}>
        Your library is <span className="font-medium text-text-heading">private to you</span>. We
        never sell your saves or show them to anyone.
      </FinePrint>
    </div>
  );
}
