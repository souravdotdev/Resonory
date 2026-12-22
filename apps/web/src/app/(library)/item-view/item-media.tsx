import { useEffect, useRef, useState } from "react";
import { Play } from "@phosphor-icons/react";
import type { ItemCard } from "@resonory/shared/schemas/items";
import { Button } from "@resonory/ui/button";
import { playerFor, type Player } from "./player";

/**
 * The Item view's media area, a 16:9 frame edge to edge: the whole Thumbnail, with Play over it when the
 * Item has a player. The player takes the Thumbnail's place only once Play is pressed, so until then its
 * provider is asked for nothing and learns nothing. Without a player and without a Thumbnail (or with one
 * that won't load: its signed link may have run out since the Library loaded) there is no frame at all.
 *
 * Give it the Item's id as its `key`: another Item then starts afresh, with the last one's player gone.
 */
export function ItemMedia({ item }: { item: ItemCard }) {
  const [brokenUrl, setBrokenUrl] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const player = playerFor(item);
  const thumbnailUrl = item.thumbnailUrl === brokenUrl ? null : item.thumbnailUrl;

  if (player && playing) return <PlayerFrame player={player} />;
  if (!player && !thumbnailUrl) return null;
  return (
    <div className="relative aspect-video w-full bg-canvas">
      {thumbnailUrl && (
        // eslint-disable-next-line @next/next/no-img-element -- signed, short-lived private link (ADR 0008)
        <img
          src={thumbnailUrl}
          alt=""
          onError={() => setBrokenUrl(thumbnailUrl)}
          className="block size-full object-contain"
        />
      )}
      {player && (
        <div className="absolute inset-0 grid place-items-center">
          <Button onClick={() => setPlaying(true)}>
            <Play size={20} aria-hidden />
            Play
          </Button>
        </div>
      )}
    </div>
  );
}

// YouTube's and SoundCloud's players fill the frame. Spotify's draws itself at a few set heights and leaves
// the rest bare, so it gets the tallest of them that fits.
const PLAYER_HEIGHT = {
  YouTube: "h-full",
  Spotify: "h-[152px] @min-[626px]:h-[352px]",
  SoundCloud: "h-full",
} satisfies Record<Player["provider"], string>;

function PlayerFrame({ player }: { player: Player }) {
  const frameRef = useRef<HTMLDivElement>(null);

  // Play goes away when pressed, and focus with it. It moves beside the player rather than into it: the next
  // Tab enters the player, and until then Escape still reaches the view, which it can't from inside one.
  useEffect(() => frameRef.current?.focus({ preventScroll: true }), []);

  return (
    <div
      ref={frameRef}
      role="group"
      aria-label="Player"
      tabIndex={-1}
      className="@container flex aspect-video w-full items-center bg-canvas outline-none"
    >
      <iframe
        src={player.src}
        title={`${player.provider} player`}
        allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
        // YouTube refuses to play for a page that doesn't say where it is; the origin is all any of them gets.
        referrerPolicy="strict-origin-when-cross-origin"
        // The light scheme keeps the frame see-through: a page of another scheme than its frame's gets a white one.
        className={`block w-full scheme-light ${PLAYER_HEIGHT[player.provider]}`}
      />
    </div>
  );
}
