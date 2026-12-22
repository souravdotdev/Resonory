# Notices

This folder is a vendored part of [Limeplay](https://github.com/winoffrg/limeplay), copyright (c) 2022
Rohan Gupta, MIT licensed. The licence is in `LICENSE` beside this file and must stay with these files. The
source is Limeplay's shadcn registry (`https://limeplay.winoffrg.dev/r/<name>.json`) as of commit
`b1ca5329181931c9f453e1310d9ba73ea088c3df`.

What is here: the store (`media-provider`), the media, player, playback, timeline and volume features
(`use-*`), and the timeline slider (`timeline-control`). Its blocks, buttons, captions, playlists and
stylesheets are not copied, and neither is any shadcn setup: `item-view/file-player.tsx` draws the player with
this app's own design tokens.

Changed from upstream:

- imports point at this folder, and each file has a header;
- `use-player`: only Shaka Player's normal build is loaded, never its debug one; a failure to download it is
  reported as a `playererror`, which upstream lets go by; and `window.shaka` isn't set;
- `timeline-control`: no colours or focus outline of its own (upstream's use shadcn's token names);
- `time` keeps only `formatTimestamp`, and `utils` only the helpers these files use;
- `clamp` and `cn` in `utils` are ours, in place of the `lodash.clamp` and `cnfast` packages.

Shaka Player (Apache-2.0), Zustand, Immer and Base UI (all MIT) are ordinary dependencies of `apps/web`.
