import { FeatureCard } from "./feature-card";

/**
 * Slot for #254: the search field holding a question and two result cards
 * whose titles share none of its words (7s story). Replace this placeholder,
 * which only holds the illustration's size, with the illustration.
 */
function SearchIllustration() {
  return <div className="min-h-[222px] w-full max-w-[340px]" />;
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
