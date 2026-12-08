/**
 * The Resonory mark ("a note and its echo") as inline SVG in currentColor, from the v2 logo kit: the symbol
 * alone, with no wordmark. It is the logo in the app's top bar and on the sign-in screen. It is decorative:
 * whatever holds it (a link, a heading) carries the name for screen readers. Sized by height; the width follows.
 */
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
