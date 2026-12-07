"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@resonory/ui/button";
import type { MeResponse } from "@resonory/shared/schemas/auth";
import { LogoLockup } from "@/components/logo-lockup";

/** The avatar the User's Google profile gave, or their initial on a round chip when there is none (or it won't load). */
function Avatar({ user }: { user: MeResponse }) {
  const [broken, setBroken] = useState(false);

  if (user.avatarUrl && !broken) {
    return (
      // Google's avatar host is not one of ours, so Next's image optimiser is bypassed; it is decorative
      // beside the name, and sent without a referrer.
      <Image
        src={user.avatarUrl}
        alt=""
        width={32}
        height={32}
        unoptimized
        referrerPolicy="no-referrer"
        onError={() => setBroken(true)}
        className="size-8 shrink-0 rounded-full bg-surface-strong object-cover"
      />
    );
  }

  const initial = Array.from(user.displayName.trim())[0]?.toUpperCase() ?? "?";
  return (
    <span
      aria-hidden="true"
      className="flex size-8 shrink-0 items-center justify-center rounded-full border border-hairline bg-surface-strong text-[13px] leading-none font-[550] text-text-heading"
    >
      {initial}
    </span>
  );
}

/**
 * The signed-in shell's top bar (DESIGN.md "App top bar"): the canvas, 56px tall, the logo lockup on the
 * left, the Save action and the User on the right. Search and the tag filter row arrive with the Library
 * slice. It has no fill or shadow of its own; a hairline appears under it once the page has scrolled.
 */
export function AppTopBar({ user }: { user: MeResponse }) {
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);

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
          href="/"
          aria-label="Resonory, your Library"
          className="rounded-[6px] outline-offset-4 outline-text-heading focus-visible:outline-2 focus-visible:outline-solid"
        >
          <LogoLockup className="h-[22px] w-fit text-text-heading" />
        </Link>

        <div className="flex items-center gap-3 sm:gap-4">
          <Button onClick={() => router.push("/save")}>Save</Button>
          <div className="flex min-w-0 items-center gap-2 text-sm/5 text-text-heading">
            <Avatar user={user} />
            <span className="max-w-[16ch] truncate max-sm:sr-only sm:max-w-[24ch]">
              {user.displayName}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
