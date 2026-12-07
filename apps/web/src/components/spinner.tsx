import "./spinner.css";

/** A 16px spinner turning steadily (linear, 900ms a turn); under reduced motion it holds still beside its words. */
export function Spinner() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="spinner-turn size-4" fill="none">
      <circle cx="8" cy="8" r="6" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2" />
      <path d="M8 2a6 6 0 0 1 6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
