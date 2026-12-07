import type { SignIn } from "./use-sign-in";

/** The props every variant receives: the shared behaviour, nothing else. */
export interface VariantProps {
  signIn: SignIn;
}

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

/** A one-colour Google "G" in currentColor, so the screen stays near-monochrome. */
export function GoogleGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="currentColor">
      <path d="M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z" />
    </svg>
  );
}

/** A 16px spinner turning on the spring at 900ms; under reduced motion it holds still beside its words. */
export function Spinner() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="proto-spin size-4" fill="none">
      <circle cx="8" cy="8" r="6" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2" />
      <path d="M8 2a6 6 0 0 1 6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/** What the screen says Resonory is, in one sentence. */
export const WHAT_IT_IS = "Resonory keeps what you save online and brings it back when it matters.";

/** The privacy line: accurate to the identity-only scopes the API asks Google for. */
export const PRIVACY_LINE =
  "Everything in your Library is private to you. Google shares only your name, email and photo.";
