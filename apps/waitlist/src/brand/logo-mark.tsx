import { brandColors } from "@/brand/colors";

/**
 * The v2 logo's symbol: two offset pills, from
 * `assets/Resonory-Logo-v2/01-Symbol/SVG/resonory-symbol_light_transparent.svg`.
 * Decorative: the link around it names the brand.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 199 110"
      aria-hidden="true"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        fill={brandColors.textHeading}
        fillRule="evenodd"
        d="M33.5 0L117.5 0C136 0 151 15 151 33.5C151 52 136 67 117.5 67L33.5 67C15 67 0 52 0 33.5C0 15 15 0 33.5 0ZM81.5 43L165.5 43C184 43 199 58 199 76.5C199 95 184 110 165.5 110L81.5 110C63 110 48 95 48 76.5C48 58 63 43 81.5 43Z"
      />
    </svg>
  );
}
