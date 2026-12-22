import { describe, expect, it } from "vitest";
import { playerFor } from "./player";

const src = (type: "video" | "audio", sourceUrl: string) => playerFor({ type, sourceUrl })?.src;

const PAST_THE_NAME = "?token=a.b&t=1#part";

describe("playerFor", () => {
  it.each([
    "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    "https://youtube.com/watch/?list=PL123&v=dQw4w9WgXcQ&t=42s",
    "https://m.youtube.com/watch?v=dQw4w9WgXcQ",
    "https://music.youtube.com/watch?v=dQw4w9WgXcQ",
    "http://www.youtube.com/shorts/dQw4w9WgXcQ",
    "https://www.youtube.com/live/dQw4w9WgXcQ?si=abc",
    "https://youtu.be/dQw4w9WgXcQ?si=abc",
  ])("plays %s on YouTube's no-cookie domain", (sourceUrl) => {
    expect(playerFor({ type: "video", sourceUrl })).toEqual({
      kind: "embed",
      provider: "YouTube",
      src: "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1",
    });
  });

  it.each(["track", "album", "playlist", "episode", "show"])("plays a Spotify %s", (kind) => {
    const player = {
      kind: "embed",
      provider: "Spotify",
      src: `https://open.spotify.com/embed/${kind}/4uLU6hMCjMI75M1A2tKUQC`,
    };
    for (const path of [kind, `intl-de/${kind}`, `intl-pt-BR/${kind}`]) {
      const sourceUrl = `https://open.spotify.com/${path}/4uLU6hMCjMI75M1A2tKUQC?si=abc`;
      expect(playerFor({ type: "audio", sourceUrl })).toEqual(player);
    }
  });

  it.each([
    ["https://soundcloud.com/forss/flickermood", "forss%2Fflickermood"],
    ["https://www.soundcloud.com/forss/flickermood/?utm_source=x#t=1", "forss%2Fflickermood"],
    ["https://m.soundcloud.com/a_b/sets/soul-hack", "a_b%2Fsets%2Fsoul-hack"],
  ])("plays %s on SoundCloud", (sourceUrl, path) => {
    expect(playerFor({ type: "audio", sourceUrl })).toEqual({
      kind: "embed",
      provider: "SoundCloud",
      src: `https://w.soundcloud.com/player/?url=https%3A%2F%2Fsoundcloud.com%2F${path}&auto_play=true&hide_related=true&visual=true`,
    });
  });

  it.each([
    "https://youtube.com.evil.example/watch?v=dQw4w9WgXcQ",
    "https://notyoutube.com/watch?v=dQw4w9WgXcQ",
    "https://evil.youtube.com/watch?v=dQw4w9WgXcQ",
    "https://www.youtube.com@evil.example/watch?v=dQw4w9WgXcQ",
    "https://evil.example/?u=https://youtu.be/dQw4w9WgXcQ",
    "https://spotify.com/track/4uLU6hMCjMI75M1A2tKUQC",
    "https://open.spotify.com.evil.example/track/4uLU6hMCjMI75M1A2tKUQC",
    "https://soundcloud.com.evil.example/forss/flickermood",
    "https://xsoundcloud.com/forss/flickermood",
  ])("has no player for the lookalike %s", (sourceUrl) => {
    expect(src("video", sourceUrl)).toBeUndefined();
    expect(src("audio", sourceUrl)).toBeUndefined();
  });

  it.each([
    "https://www.youtube.com/",
    "https://www.youtube.com/@channel",
    "https://www.youtube.com/playlist?list=PL1234567890",
    "https://www.youtube.com/watch",
    "https://www.youtube.com/watch?v=short",
    "https://www.youtube.com/watch?v=dQw4w9WgXcQ%22onload",
    "https://www.youtube.com/watch?v=../../evil1",
    "https://youtu.be/dQw4w9WgXcQ/more",
    "https://open.spotify.com/artist/4uLU6hMCjMI75M1A2tKUQC",
    "https://open.spotify.com/track/tooshort",
    "https://open.spotify.com/track/4uLU6hMCjMI75M1A2tK%2F.",
    "https://soundcloud.com/forss",
    "https://soundcloud.com/forss/likes",
    "https://soundcloud.com/forss/sets",
    "https://soundcloud.com/forss/sets/",
    "https://soundcloud.com/search/sounds",
    "https://soundcloud.com/forss/flicker%26visual%3Dfalse",
    "https://on.soundcloud.com/AbCd1",
    "https://vimeo.com/76979871",
    "https://example.com/film",
    "https://example.com/film.mp4/about",
    "https://example.com/?file=film.mp4",
    "https://example.com/#film.mp4",
    "https://example.com/mp4",
    "https://example.com/film.m3u8",
    "https://example.com/film.mpd",
    "https://example.com/film.avi",
    "https://example.com/song.oga",
    "https://example.com/song.opus",
    "https://www.youtube.com/film.mp4",
    "ftp://example.com/film.mp4",
    "ftp://youtu.be/dQw4w9WgXcQ",
    "not an address",
  ])("has no player for %s, which has no playable form", (sourceUrl) => {
    expect(src("video", sourceUrl)).toBeUndefined();
    expect(src("audio", sourceUrl)).toBeUndefined();
  });

  it.each(["mp4", "m4v", "mov", "webm", "mkv", "mp3", "m4a", "aac", "ogg", "wav", "flac", "MP4"])(
    "plays a .%s file from any host, at the address as it was saved",
    (extension) => {
      const sourceUrl = `https://cdn.example.com/a%20b/file.${extension}${PAST_THE_NAME}`;
      expect(playerFor({ type: "video", sourceUrl })).toEqual({
        kind: "file",
        media: "video",
        src: sourceUrl,
      });
      expect(playerFor({ type: "audio", sourceUrl })).toEqual({
        kind: "file",
        media: "audio",
        src: sourceUrl,
      });
    },
  );

  it.each(["article", "post", "link", null] as const)(
    "has no player for an Item of type %s",
    (type) => {
      expect(playerFor({ type, sourceUrl: "https://youtu.be/dQw4w9WgXcQ" })).toBeNull();
      expect(playerFor({ type, sourceUrl: "https://example.com/film.mp4" })).toBeNull();
    },
  );
});
