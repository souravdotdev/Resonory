"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { MeResponse } from "@resonory/shared/schemas/auth";
import { LogoMark } from "@/components/logo-mark";
import { DASHBOARD_PATH } from "@/lib/routes";
import { useHeaderRowSlot } from "./header-row";
import { ProfileMenu } from "./profile-menu";

/**
 * The signed-in shell's top bar (DESIGN.md "App top bar"): the canvas, 56px tall, the logo mark alone (no
 * wordmark) on the left and the profile button on the right, which opens the menu with who is signed in and Sign out.
 * Under them is an optional second row that a page fills (the Library's search); it takes no room while empty
 * and is pinned with the bar. The bar has no fill or shadow of its own; one hairline, under the whole header,
 * appears once the page has scrolled.
 */
export function AppTopBar({ user }: { user: MeResponse }) {
  const [scrolled, setScrolled] = useState(false);
  const headerRow = useHeaderRowSlot();

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 0);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return (
    <header
      data-scrolled={scrolled}
      className="sticky top-0 z-10 border-b border-transparent bg-canvas [transition:border-color_150ms_var(--ease-spring)] data-[scrolled=true]:border-hairline"
    >
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          href={DASHBOARD_PATH}
          aria-label="Resonory, your Library"
          className="rounded-[6px] outline-offset-4 outline-text-heading focus-visible:outline-2 focus-visible:outline-solid"
        >
          <LogoMark className="h-[22px] w-fit text-text-heading" />
        </Link>

        <ProfileMenu user={user} />
      </div>

      {/* The optional second row: a page draws its controls here (see header-row.tsx). Empty, it takes no
          room, so the header is 56px; with a 40px field it is 108px (56 + 40 + 12 under it). */}
      <div
        ref={headerRow}
        data-header-row
        className="mx-auto max-w-[1440px] px-4 pb-3 empty:hidden sm:px-6"
      />
    </header>
  );
}
