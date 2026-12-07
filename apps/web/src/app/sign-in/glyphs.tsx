/** The Resonory mark ("a note and its echo") as inline SVG in currentColor, from the v2 logo kit. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 199 110" aria-hidden="true" className={className} fill="currentColor">
      <path
        fillRule="evenodd"
        d="M33.5 0L117.5 0C136 0 151 15 151 33.5C151 52 136 67 117.5 67L33.5 67C15 67 0 52 0 33.5C0 15 15 0 33.5 0ZM81.5 43L165.5 43C184 43 199 58 199 76.5C199 95 184 110 165.5 110L81.5 110C63 110 48 95 48 76.5C48 58 63 43 81.5 43Z"
      />
    </svg>
  );
}

/**
 * Google's own four-colour "G", unaltered, as its sign-in button guidance asks. It sits on the primary
 * button's off-white fill, which is within the guidance's light button treatment.
 */
export function GoogleGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        fill="#4285F4"
        d="M23.52 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.81z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.07 7.94-2.91l-3.88-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.28v3.09A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.29 14.29A7.2 7.2 0 0 1 4.91 12c0-.8.14-1.57.38-2.29V6.62H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.38l4.01-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.69 1.28 6.62l4.01 3.09C6.23 6.88 8.88 4.77 12 4.77z"
      />
    </svg>
  );
}

/** A 16px spinner turning steadily (linear, 900ms a turn); under reduced motion it holds still beside its words. */
export function Spinner() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="sign-in-spin size-4" fill="none">
      <circle cx="8" cy="8" r="6" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2" />
      <path d="M8 2a6 6 0 0 1 6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
