"use client";

import { useState } from "react";
import Image from "next/image";
import type { MeResponse } from "@resonory/shared/schemas/auth";

/** The avatar the User's Google profile gave, or their initial on a round chip when there is none (or it won't load). */
export function Avatar({ user }: { user: MeResponse }) {
  const [broken, setBroken] = useState(false);

  if (user.avatarUrl && !broken) {
    return (
      // Google's avatar host is not one of ours, so Next's image optimiser is bypassed; it is decorative
      // inside the profile button, which carries the User's name, and sent without a referrer.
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
