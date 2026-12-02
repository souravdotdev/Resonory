import { CueCard } from "./cue-card";
import { PrivateCard } from "./private-card";
import { ReminderCard } from "./reminder-card";
import { ResurfacingCard } from "./resurfacing-card";
import { SaveCard } from "./save-card";
import { SearchCard } from "./search-card";

/**
 * "What Resonory does with your saves": the heading, the intro and the
 * bento grid of six feature cards. Six columns from 1024px (the large card
 * spans two rows), two from 640px, one on phones.
 *
 * Each card is its own file: a FeatureCard with its copy and its
 * illustration, so a card is built or changed without touching the others.
 */
export function FeaturesSection() {
  return (
    <section aria-labelledby="features" className="px-[clamp(20px,5.56vw,80px)] pt-36 pb-24">
      <div className="mx-auto max-w-[1280px]">
        <div className="mx-auto mb-12 max-w-[640px] text-center">
          <h2
            id="features"
            className="text-[32px] leading-[38px] font-[525] tracking-[-0.005em] text-balance text-text-heading"
          >
            What Resonory does with your saves
          </h2>
          <p className="mt-3 text-[15px] leading-6 text-pretty text-text-body sm:text-[17px] sm:leading-7">
            You keep saving the way you do now. Resonory{" "}
            <span className="font-medium text-text-heading">does the remembering</span>.
          </p>
        </div>

        <div className="grid auto-rows-[minmax(232px,auto)] grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-6">
          <ResurfacingCard />
          <SaveCard />
          <SearchCard />
          <CueCard />
          <ReminderCard />
          <PrivateCard />
        </div>
      </div>
    </section>
  );
}
