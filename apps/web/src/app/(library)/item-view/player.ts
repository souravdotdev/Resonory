import type { ItemCard } from "@resonory/shared/schemas/items";

/** A provider's own player, shown in a frame. `src` holds only an id or path this file has checked. */
interface EmbedPlayer {
  kind: "embed";
  provider: "YouTube" | "Spotify" | "SoundCloud";
  src: string;
}

/** A media file, played by the app's own player. `src` is the Source URL itself, so it can be on any host. */
interface FilePlayer {
  kind: "file";
  media: "video" | "audio";
  src: string;
}

/** How the Item view plays an Item. `kind` says which component does it. */
export type Player = EmbedPlayer | FilePlayer;

// The file types seen to play in Chromium, through Shaka, from a host that sends no CORS headers. The worker
// types three more as Video or Audio that don't: no browser plays .avi, and Shaka turns down .oga and .opus.
// Whether a file of these types plays depends on what is in it and on the browser: one that doesn't falls back
// to the Thumbnail.
const MEDIA_FILE = /\.(?:mp4|m4v|mov|webm|mkv|mp3|m4a|aac|ogg|wav|flac)$/i;

const YOUTUBE_ID = /^[\w-]{11}$/;
const YOUTUBE_PATH = /^\/(?:shorts|live)\/([^/]+)\/?$/;
const SPOTIFY_PATH =
  /^\/(?:intl-[a-zA-Z-]+\/)?(track|album|playlist|episode|show)\/([a-zA-Z\d]{22})\/?$/;
// Two-part addresses that are SoundCloud's own pages or a profile's lists, not a track.
const SOUNDCLOUD_PATH =
  /^\/(?!(?:discover|search|stream|upload|you|charts|people|pages|settings)\/)([\w-]+)\/(sets\/[\w-]+|(?!(?:sets|tracks|albums|reposts|likes|followers|following|popular-tracks|comments)\/?$)[\w-]+)\/?$/;

function youTube(id: string | null | undefined): Player | null {
  if (!id || !YOUTUBE_ID.test(id)) return null;
  return {
    kind: "embed",
    provider: "YouTube",
    src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1`,
  };
}

function youTubePage(url: URL): Player | null {
  const id = /^\/watch\/?$/.test(url.pathname)
    ? url.searchParams.get("v")
    : YOUTUBE_PATH.exec(url.pathname)?.[1];
  return youTube(id);
}

function spotify(url: URL): Player | null {
  const [, form, id] = SPOTIFY_PATH.exec(url.pathname) ?? [];
  if (!form || !id) return null;
  return {
    kind: "embed",
    provider: "Spotify",
    src: `https://open.spotify.com/embed/${form}/${id}`,
  };
}

function soundCloud(url: URL): Player | null {
  const [, profile, sound] = SOUNDCLOUD_PATH.exec(url.pathname) ?? [];
  if (!profile || !sound) return null;
  // Its player has no ids of its own to take: it is given the sound's address, put together again from the
  // checked parts.
  const params = new URLSearchParams({
    url: `https://soundcloud.com/${profile}/${sound}`,
    auto_play: "true",
    hide_related: "true",
    visual: "true",
  });
  return {
    kind: "embed",
    provider: "SoundCloud",
    src: `https://w.soundcloud.com/player/?${params}`,
  };
}

/** Matched whole, so a lookalike (`youtube.com.evil.example`) or an unknown subdomain gets no player. */
const PROVIDERS = new Map<string, (url: URL) => Player | null>([
  ["youtube.com", youTubePage],
  ["www.youtube.com", youTubePage],
  ["m.youtube.com", youTubePage],
  ["music.youtube.com", youTubePage],
  ["youtu.be", (url) => youTube(url.pathname.slice(1))],
  ["open.spotify.com", spotify],
  ["soundcloud.com", soundCloud],
  ["www.soundcloud.com", soundCloud],
  ["m.soundcloud.com", soundCloud],
]);

/**
 * The player for an Item, from its type and Source URL, or null when it has none: any type but Video and
 * Audio, an address on a provider's site that isn't something to play, or one anywhere else that isn't a
 * media file's.
 */
export function playerFor({
  type,
  sourceUrl,
}: Pick<ItemCard, "type" | "sourceUrl">): Player | null {
  if (type !== "video" && type !== "audio") return null;
  if (!URL.canParse(sourceUrl)) return null;
  const url = new URL(sourceUrl);
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  const provider = PROVIDERS.get(url.hostname);
  if (provider) return provider(url);
  return MEDIA_FILE.test(url.pathname) ? { kind: "file", media: type, src: url.href } : null;
}
