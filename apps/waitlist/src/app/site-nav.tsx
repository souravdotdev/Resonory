import Link from "next/link";
import { LogoMark } from "@/brand/logo-mark";

/**
 * The header every page shares: the v2 logo mark alone, top left, linking
 * home. Nothing else sits in it.
 */
export function SiteNav() {
  return (
    <header className="flex items-center justify-between px-[clamp(20px,5.56vw,80px)] py-6">
      <Link
        href="/"
        aria-label="Resonory home"
        className="flex h-11 items-center rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text-heading"
      >
        <LogoMark className="block h-[22px] w-auto" />
      </Link>
    </header>
  );
}
