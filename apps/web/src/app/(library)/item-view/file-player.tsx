import { useEffect, useEffectEvent, type ReactNode } from "react";
import { Pause, Play, SpeakerHigh, SpeakerX } from "@phosphor-icons/react";
import { createMediaKit, useMediaEvents } from "@/components/limeplay/media-provider";
import { formatTimestamp } from "@/components/limeplay/time";
import * as Timeline from "@/components/limeplay/timeline-control";
import { mediaFeature, useMediaStore } from "@/components/limeplay/use-media";
import {
  isPlayInterruption,
  MediaReadyState,
  playbackFeature,
  usePlaybackStore,
} from "@/components/limeplay/use-playback";
import { playerFeature, usePlayerStore, type PlayerEvents } from "@/components/limeplay/use-player";
import { timelineFeature, useTimelineStore } from "@/components/limeplay/use-timeline";
import { useVolumeStore, volumeFeature } from "@/components/limeplay/use-volume";

export interface FilePlayerProps {
  media: "video" | "audio";
  /** The file's address, on any host. It is only ever given to the media element, so the host needs no CORS. */
  src: string;
  thumbnailUrl: string | null;
  /** The file can't be played here: its host refused it or is gone, or the browser doesn't know its format. */
  onFail: () => void;
}

const { MediaProvider } = createMediaKit({
  features: [
    mediaFeature(),
    playerFeature(),
    playbackFeature(),
    volumeFeature(),
    timelineFeature(),
  ] as const,
});

/**
 * Plays one video or audio file with Limeplay, which drives Shaka Player, and starts at once. Import it only
 * when Play is pressed: both are large. Taking it off the page stops the file and its download.
 */
export function FilePlayer({ media, src, thumbnailUrl, onFail }: FilePlayerProps) {
  return (
    <MediaProvider>
      <div className="group/player relative size-full">
        <MediaElement media={media} thumbnailUrl={thumbnailUrl} />
        <Controls canHide={media === "video"} />
      </div>
      <Source src={src} onFail={onFail} />
    </MediaProvider>
  );
}

/** Loads the file into the player and plays it, and says so when it can't be. */
function Source({ src, onFail }: Pick<FilePlayerProps, "src" | "onFail">) {
  const player = usePlayerStore((state) => state.instance);
  const play = usePlaybackStore((state) => state.play);
  const broken = usePlaybackStore((state) => state.status === "error");
  const events = useMediaEvents<PlayerEvents>();
  const fail = useEffectEvent(onFail);

  useEffect(() => events.on("playererror", () => fail()), [events]);

  useEffect(() => {
    if (broken) fail();
  }, [broken]);

  useEffect(() => {
    if (!player) return;
    let gone = false;
    // Off, or Shaka downloads a whole MP3 by script to read its tags, which a host without CORS refuses.
    player.configure("streaming.processSrcEqualMetadata", false);
    player
      .load(src)
      .then(() => (gone ? undefined : play()))
      .catch((error: unknown) => {
        // A browser that won't start sound by itself leaves the file loaded, waiting for the play button.
        if (!gone && !isPlayInterruption(error)) fail();
      });
    return () => {
      gone = true;
    };
  }, [player, src, play]);

  return null;
}

function MediaElement({ media, thumbnailUrl }: Pick<FilePlayerProps, "media" | "thumbnailUrl">) {
  const setMediaElement = useMediaStore((state) => state.setMediaElement);
  const togglePaused = usePlaybackStore((state) => state.togglePaused);
  const ready = useReady();

  if (media === "video") {
    return (
      <video
        ref={setMediaElement}
        poster={thumbnailUrl ?? undefined}
        playsInline
        onClick={() => ready && void togglePaused()}
        className="block size-full object-contain"
      />
    );
  }
  return (
    <>
      {thumbnailUrl && (
        // eslint-disable-next-line @next/next/no-img-element -- signed, short-lived private link (ADR 0008)
        <img src={thumbnailUrl} alt="" className="block size-full object-contain" />
      )}
      <audio ref={setMediaElement} />
    </>
  );
}

/** Whether there is something to play or seek yet. */
function useReady() {
  return usePlaybackStore((state) => state.readyState >= MediaReadyState.HAVE_METADATA);
}

/**
 * Play and pause, the timeline, the time and mute, along the foot of the frame. Over a video that is playing
 * they show only while the pointer is over it or the keyboard is on them.
 */
function Controls({ canHide }: { canHide: boolean }) {
  const ready = useReady();
  const paused = usePlaybackStore((state) => state.paused);
  const togglePaused = usePlaybackStore((state) => state.togglePaused);
  const muted = useVolumeStore((state) => state.muted);
  const toggleMute = useVolumeStore((state) => state.toggleMute);
  const hides = canHide && ready && !paused;

  return (
    <div
      className={`absolute inset-x-0 bottom-0 flex h-12 items-center gap-2 bg-canvas/90 px-2 transition-opacity duration-300 ease-spring ${
        hides
          ? "opacity-0 group-hover/player:opacity-100 group-has-focus-visible/player:opacity-100"
          : ""
      }`}
    >
      <ControlButton
        label={paused ? "Play" : "Pause"}
        disabled={!ready}
        onClick={() => void togglePaused()}
      >
        {paused ? <Play size={20} aria-hidden /> : <Pause size={20} aria-hidden />}
      </ControlButton>
      <Timeline.Root
        aria-label="Timeline"
        className="min-w-0 grow cursor-pointer touch-none [--lp-timeline-track-height:36px] data-disabled:cursor-default"
      >
        <Timeline.Track className="top-4 h-1! rounded-full bg-fill-hover">
          <Timeline.Progress className="rounded-full bg-accent" />
          <Timeline.Thumb
            aria-label="Seek"
            className="size-3 rounded-full bg-accent outline-offset-2 outline-text-heading has-focus-visible:outline-2 has-focus-visible:outline-solid"
          />
        </Timeline.Track>
      </Timeline.Root>
      <Time />
      <ControlButton label={muted ? "Unmute" : "Mute"} disabled={!ready} onClick={toggleMute}>
        {muted ? <SpeakerX size={20} aria-hidden /> : <SpeakerHigh size={20} aria-hidden />}
      </ControlButton>
    </div>
  );
}

function Time() {
  const currentTime = useTimelineStore((state) => state.currentTime);
  const duration = useTimelineStore((state) => state.duration);
  const hours = duration >= 3600;
  return (
    <span className="px-1 text-xs/4 whitespace-nowrap text-text-body tabular-nums">
      {formatTimestamp(currentTime, hours)} / {formatTimestamp(duration, hours)}
    </span>
  );
}

function ControlButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-[10px] text-text-secondary outline-offset-0 outline-text-heading transition-colors duration-150 ease-spring focus-visible:outline-2 focus-visible:outline-solid enabled:hover:bg-fill-hover enabled:hover:text-text-heading disabled:cursor-default disabled:text-text-faint"
    >
      {children}
    </button>
  );
}
