import { FeatureCard } from "./feature-card";

/**
 * Slot for #255: an open date picker with the 14th picked and the save due
 * that day risen in (6s story). Replace this placeholder, which only holds
 * the illustration's size, with the illustration.
 */
function ReminderIllustration() {
  return <div className="h-[284px]" />;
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
