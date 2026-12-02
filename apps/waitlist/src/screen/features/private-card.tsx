import { FeatureCard } from "./feature-card";

/**
 * Slot for #255: six translucent saves behind an "Only you can see your
 * library" pill (5s story). Replace this placeholder, which only holds the
 * illustration's size, with the illustration.
 */
function PrivateIllustration() {
  return <div className="h-[284px]" />;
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
