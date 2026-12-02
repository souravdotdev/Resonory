import { FeatureCard } from "./feature-card";

/**
 * Slot for #254: a browser that searches and opens an article, and the Cue
 * arriving from the top-right corner, "You saved this 4 months ago" (8s
 * story). Replace this placeholder, which only holds the illustration's
 * size, with the illustration.
 */
function CueIllustration() {
  return <div className="h-[204px]" />;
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
