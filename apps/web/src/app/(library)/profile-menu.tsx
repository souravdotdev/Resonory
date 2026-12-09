"use client";

import { useRef } from "react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { MeResponse } from "@resonory/shared/schemas/auth";
import { signOut } from "@/lib/api";
import { tryFailure } from "@/lib/notify";
import { API_KEY_SETTINGS_PATH } from "@/lib/routes";
import { Avatar } from "./avatar";
import "./profile-menu.css";

/** A failed sign-out's error toast. Each try has its own, so a retry that fails at once still shows (see `tryFailure`). */
const signOutFailure = tryFailure("sign-out-failed");

/**
 * The profile button at the top bar's right edge and the menu it opens (DESIGN.md "App top bar"): who is
 * signed in, Settings (the API key page) and Sign out. The button is the User's avatar alone, named for screen readers with their
 * Display name; the name and email are shown inside the menu. Radix handles what a menu needs to be one:
 * it opens from the keyboard, moves focus into the menu and back to the button, closes on Escape or a press
 * outside, and escapes the sticky bar so nothing clips it.
 *
 * Signing out asks the API to end the Session, then goes to sign-in. If the API can't, the User stays
 * where they are with an error toast.
 */
export function ProfileMenu({ user }: { user: MeResponse }) {
  const router = useRouter();
  const signingOut = useRef(false);

  async function handleSignOut() {
    if (signingOut.current) return;
    signingOut.current = true;
    signOutFailure.begin();
    try {
      await signOut();
      router.replace("/sign-in");
    } catch {
      signOutFailure.fail(
        "We couldn't sign you out just now. Check your connection and try again.",
      );
      signingOut.current = false;
    }
  }

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          aria-label={`Profile menu, ${user.displayName}`}
          // 40px to press, a 32px avatar inside it; pulled right 4px so the avatar, not its halo, meets the page's edge.
          className="-mr-1 grid size-10 shrink-0 cursor-pointer place-items-center rounded-full outline-offset-2 outline-text-heading transition-colors duration-150 ease-spring hover:bg-fill-hover focus-visible:outline-2 focus-visible:outline-solid data-[state=open]:bg-fill-hover"
        >
          <Avatar user={user} />
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={6}
          collisionPadding={16}
          className="profile-menu z-20 w-56 max-w-[calc(100vw-2rem)] rounded-[14px] bg-surface-strong p-1.5 font-sans shadow-[0_24px_48px_-16px_rgb(0_0_0/0.6),0_2px_8px_rgb(0_0_0/0.35)]"
        >
          <DropdownMenu.Label className="px-3 pt-2 pb-2.5">
            <span className="block truncate text-sm/5 font-[550] text-text-heading">
              {user.displayName}
            </span>
            <span className="block truncate text-[13px] leading-5 text-text-secondary">
              {user.email}
            </span>
          </DropdownMenu.Label>
          <DropdownMenu.Separator className="mx-1.5 mb-1.5 h-px bg-hairline" />
          <DropdownMenu.Item
            asChild
            className="flex h-9 cursor-pointer items-center rounded-[10px] px-3 text-sm/5 text-text-heading outline-none select-none data-[highlighted]:bg-fill-hover"
          >
            <Link href={API_KEY_SETTINGS_PATH}>Settings</Link>
          </DropdownMenu.Item>
          <DropdownMenu.Item
            onSelect={handleSignOut}
            className="flex h-9 cursor-pointer items-center rounded-[10px] px-3 text-sm/5 text-text-heading outline-none select-none data-[highlighted]:bg-fill-hover"
          >
            Sign out
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
