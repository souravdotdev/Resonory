import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
  type RefObject,
} from "react";
import { Play } from "@phosphor-icons/react";
import type { ItemCard } from "@resonory/shared/schemas/items";
import { Button } from "@resonory/ui/button";
import { Spinner } from "@/components/spinner";
import { showNotice } from "@/lib/notify";
import type { FilePlayerProps } from "./file-player";
import { ITEM_PLAYER_ATTRIBUTE } from "./item-steps";
import { playerFor, type Player } from "./player";

type EmbedPlayer = Extract<Player, { kind: "embed" }>;

/**
 * The Item view's media area, a 16:9 frame edge to edge: the whole Thumbnail, with Play over it when the
 * Item has a player. The player takes the Thumbnail's place only once Play is pressed, so until then its
 * provider, or the file's host, is asked for nothing and learns nothing. A file that won't play gives the
 * Thumbnail its place back, without Play. Without a player and without a Thumbnail (or with one that won't
 * load: its signed link may have run out since the Library loaded) there is no frame at all.
 *
 * Give it the Item's id as its `key`: another Item then starts afresh, with the last one's player gone.
 */
export function ItemMedia({ item }: { item: ItemCard }) {
  const [brokenUrl, setBrokenUrl] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [unplayable, setUnplayable] = useState(false);
  const frameRef = useRef<HTMLDivElement>(null);
  const player = unplayable ? null : playerFor(item);
  const thumbnailUrl = item.thumbnailUrl === brokenUrl ? null : item.thumbnailUrl;

  function giveUp() {
    // The player goes, and with it any focus it has: the view takes that, unless the User has moved it on.
    const frame = frameRef.current;
    if (frame?.contains(document.activeElement)) {
      frame.closest<HTMLElement>("[role=dialog]")?.focus({ preventScroll: true });
    }
    setUnplayable(true);
    showNotice("unplayable-file", "This file won't play here. Try opening its source.");
  }

  if (player && playing) {
    return (
      <PlayerFrame frameRef={frameRef}>
        {player.kind === "embed" ? (
          <ProviderPlayer player={player} />
        ) : (
          <LoadedFilePlayer
            media={player.media}
            src={player.src}
            thumbnailUrl={thumbnailUrl}
            onFail={giveUp}
          />
        )}
      </PlayerFrame>
    );
  }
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
} satisfies Record<EmbedPlayer["provider"], string>;

function ProviderPlayer({ player }: { player: EmbedPlayer }) {
  return (
    <iframe
      src={player.src}
      title={`${player.provider} player`}
      allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
      // YouTube refuses to play for a page that doesn't say where it is; the origin is all any of them gets.
      referrerPolicy="strict-origin-when-cross-origin"
      // The light scheme keeps the frame see-through: a page of another scheme than its frame's gets a white one.
      className={`block w-full scheme-light ${PLAYER_HEIGHT[player.provider]}`}
    />
  );
}

/** The app's own player for a media file, which is only downloaded here, once Play has been pressed. */
function LoadedFilePlayer(props: FilePlayerProps) {
  const [FilePlayer, setFilePlayer] = useState<ComponentType<FilePlayerProps> | null>(null);
  const fail = useEffectEvent(props.onFail);

  useEffect(() => {
    let gone = false;
    import("./file-player").then(
      (loaded) => !gone && setFilePlayer(() => loaded.FilePlayer),
      () => !gone && fail(),
    );
    return () => {
      gone = true;
    };
  }, []);

  if (FilePlayer) return <FilePlayer {...props} />;
  return (
    <div role="status" className="grid size-full place-items-center text-text-secondary">
      <Spinner />
      <span className="sr-only">Loading the player</span>
    </div>
  );
}

/**
 * Where a player is drawn: the Thumbnail's own 16:9 frame, so nothing below it moves. Play goes away when
 * pressed, and focus with it. It moves here, beside the player rather than into it: the next Tab enters the
 * player, and until then Escape still reaches the view, which it can't from inside a provider's frame. The
 * left and right arrow keys are the player's from here on, so they don't move to another Item and stop it.
 */
function PlayerFrame({
  frameRef,
  children,
}: {
  frameRef: RefObject<HTMLDivElement | null>;
  children: ReactNode;
}) {
  useEffect(() => frameRef.current?.focus({ preventScroll: true }), [frameRef]);

  return (
    <div
      ref={frameRef}
      {...{ [ITEM_PLAYER_ATTRIBUTE]: "" }}
      role="group"
      aria-label="Player"
      tabIndex={-1}
      className="@container flex aspect-video w-full items-center bg-canvas outline-none"
    >
      {children}
    </div>
  );
}
