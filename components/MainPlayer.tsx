"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { Placeholder } from "@/components/Placeholder";
import { useLocale } from "@/components/useLocale";
import { VideoThumb } from "@/components/VideoThumb";
import { resolveEmbed } from "@/lib/embed";
import { loadVideoFile, loadVideoUrl } from "@/lib/media-store";
import type { PlayerMode, SiteSettings, VideoSlot } from "@/lib/site-settings";
import { isPlaceholderTitle } from "@/lib/youtube-title";

export function MainPlayer({ settings }: { settings: SiteSettings }) {
  const { t } = useLocale();
  const main: VideoSlot = { ...settings.player, id: "main" };
  const slots = [main, ...settings.subs];
  const original = slots.map((slot) => slot.id).join("|");
  const [order, setOrder] = useState(slots.map((slot) => slot.id));
  const [fileReady, setFileReady] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setOrder(original.split("|"));
  }, [original]);

  useEffect(() => {
    const sync = () => {
      const next: Record<string, boolean> = {};
      for (const id of original.split("|")) next[id] = Boolean(loadVideoUrl(id));
      setFileReady(next);
    };
    sync();
    window.addEventListener("darts-portal-site-settings", sync);
    return () => window.removeEventListener("darts-portal-site-settings", sync);
  }, [original]);

  const byId = new Map(slots.map((slot) => [slot.id, slot]));
  const lined = order.map((id) => byId.get(id)).filter((slot): slot is VideoSlot => Boolean(slot));
  const featured = lined[0] ?? main;
  const rest = lined.slice(1);
  const swapped = featured.id !== "main";
  const frameRef = useRef<HTMLIFrameElement>(null);

  function promote(id: string) {
    setOrder((current) => {
      const next = current.filter((item) => byId.has(item));
      const index = next.indexOf(id);
      if (index <= 0) return current;
      const previous = next[0];
      next[0] = id;
      next[index] = previous;
      return next;
    });
  }

  return (
    <section className="mx-auto w-full max-w-4xl py-4 sm:py-6">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] tracking-[0.28em] text-[#8a8a8a]">{modeLabel(featured.mode, t.player)}</p>
          {displayTitle(featured.title) ? (
            <p className="mt-1 line-clamp-2 text-sm leading-5">{displayTitle(featured.title)}</p>
          ) : null}
        </div>
        {swapped ? (
          <button
            type="button"
            className="border border-[#111111] px-3 py-1.5 text-xs tracking-[0.12em]"
            onClick={() => setOrder(slots.map((slot) => slot.id))}
          >
            {t.player.resetMain}
          </button>
        ) : null}
      </div>
      <div className="relative bg-[#f7f7f7]">
        <SlotStage slot={featured} frameRef={frameRef} />
      </div>
      <ul className="scroll-strip mt-3 flex gap-3 overflow-x-auto sm:mt-4 sm:grid sm:grid-cols-4 sm:overflow-visible">
        {rest.map((slot) => {
          const ready = slotHasMedia(slot, fileReady[slot.id]);
          const label = slotLabel(slot, t.player);
          return (
            <li key={slot.id} className="w-[46%] shrink-0 sm:w-auto">
              <button
                type="button"
                disabled={!ready}
                onClick={() => promote(slot.id)}
                className="group block w-full text-left disabled:cursor-default"
              >
                <span className={`block bg-[#f7f7f7] ${ready ? "transition duration-500 group-hover:opacity-80" : ""}`}>
                  <VideoThumb
                    custom={slot.thumbnail}
                    pageUrl={slot.mode === "popular" ? slot.videoUrl : ""}
                    alt={label}
                  />
                </span>
                <span className="mt-2 block">
                  <span className="text-[11px] tracking-[0.16em] text-[#8a8a8a]">{modeLabel(slot.mode, t.player)}</span>
                  <span className="mt-1 line-clamp-2 block text-[13px] font-medium leading-5" title={label}>
                    {label}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function displayTitle(title: string) {
  const value = title.trim();
  if (!value || isPlaceholderTitle(value) || looksLikeAddress(value)) return "";
  return value;
}

function looksLikeAddress(value: string) {
  return /^https?:\/\//i.test(value) || /(?:youtube\.com|youtu\.be|music\.youtube\.com)/i.test(value);
}

function slotLabel(slot: VideoSlot, player: { mainFallback: string; subFallback: string }) {
  const title = slot.title.trim();
  if (title && !isPlaceholderTitle(title) && !looksLikeAddress(title)) return title;
  if (slot.id === "main") return player.mainFallback;
  return title && !looksLikeAddress(title) ? title : player.subFallback;
}

function primeMuted(node: HTMLVideoElement | null) {
  if (!node || node.dataset.userSound === "1") return;
  node.muted = true;
}

function silenceCaptions(node: HTMLVideoElement | null) {
  if (!node) return;
  const hide = () => {
    for (let index = 0; index < node.textTracks.length; index += 1) {
      node.textTracks[index].mode = "disabled";
    }
  };
  hide();
  node.textTracks.onaddtrack = hide;
}

function slotHasMedia(slot: VideoSlot, hasFile = false) {
  if (slot.mode === "live") return Boolean(slot.soopUrl.trim());
  if (slot.mode === "ad") return slot.useUpload || hasFile;
  return Boolean(slot.videoUrl.trim());
}

function modeLabel(mode: PlayerMode, player: { live: string; uploaded: string; normal: string }) {
  if (mode === "live") return player.live;
  if (mode === "ad") return player.uploaded;
  return player.normal;
}

function SlotStage({
  slot,
  frameRef,
}: {
  slot: VideoSlot;
  frameRef: RefObject<HTMLIFrameElement | null>;
}) {
  const { t } = useLocale();
  const [fileUrl, setFileUrl] = useState<string | null>(null);
  const [fileTick, setFileTick] = useState(0);

  useEffect(() => {
    const sync = () => setFileTick((count) => count + 1);
    window.addEventListener("darts-portal-site-settings", sync);
    return () => window.removeEventListener("darts-portal-site-settings", sync);
  }, []);

  useEffect(() => {
    if (slot.mode !== "ad") {
      setFileUrl(null);
      return;
    }
    const remote = loadVideoUrl(slot.id);
    if (remote) {
      setFileUrl(remote);
      return;
    }
    if (!slot.useUpload) {
      setFileUrl(null);
      return;
    }
    let cancelled = false;
    let objectUrl = "";
    loadVideoFile(slot.id)
      .then((blob) => {
        if (cancelled || !blob) return;
        objectUrl = URL.createObjectURL(blob);
        setFileUrl(objectUrl);
      })
      .catch(() => {
        if (!cancelled) setFileUrl(null);
      });
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [slot.id, slot.mode, slot.useUpload, slot.uploadName, fileTick]);

  if (slot.mode === "live") return <SoopStage url={slot.soopUrl} frameRef={frameRef} />;
  if (slot.mode === "ad" && fileUrl) {
    return <MediaStage kind="file" src={fileUrl} title={slotLabel(slot, t.player)} />;
  }
  if (slot.mode === "ad") {
    if (slot.useUpload || fileUrl) return <EmptyStage text={t.player.missingFile} />;
    return slot.thumbnail.trim() ? (
      <VideoThumb custom={slot.thumbnail} pageUrl="" alt={slotLabel(slot, t.player)} />
    ) : (
      <EmptyStage text={t.player.emptyAd} />
    );
  }
  return <LinkStage url={slot.videoUrl} thumbnail={slot.thumbnail} emptyText={t.player.emptyVideo} />;
}

function LinkStage({
  url,
  thumbnail,
  emptyText,
}: {
  url: string;
  thumbnail: string;
  emptyText: string;
}) {
  const { t } = useLocale();
  const target = resolveEmbed(url);
  if (!url.trim()) {
    return thumbnail.trim() ? <VideoThumb custom={thumbnail} pageUrl="" alt="" /> : <EmptyStage text={emptyText} />;
  }
  if (!target || target.kind === "unknown" || target.kind === "soop") {
    return <FallbackStage text={t.player.badVideo} openUrl={target?.openUrl} />;
  }
  if (target.kind === "file") {
    return <MediaStage kind="file" src={target.src} title={t.player.videoTitle} />;
  }
  return <MediaStage kind="youtube" src={target.src} title={t.player.videoTitle} />;
}

function SoopStage({ url, frameRef }: { url: string; frameRef: RefObject<HTMLIFrameElement | null> }) {
  const { t } = useLocale();
  const target = resolveEmbed(url);
  if (!url.trim()) return <EmptyStage text={t.player.emptySoop} />;
  if (!target || target.kind !== "soop") {
    return <FallbackStage text={t.player.badSoop} openUrl={/^https?:\/\//i.test(url) ? url : undefined} />;
  }
  return (
    <SoopPlayer title={t.player.soopTitle} src={target.src} note={t.player.soopNote} openLabel={t.player.openSoop} openUrl={target.openUrl} frameRef={frameRef} />
  );
}

function SoopPlayer({
  title,
  src,
  note,
  openLabel,
  openUrl,
  frameRef,
}: {
  title: string;
  src: string;
  note: string;
  openLabel: string;
  openUrl: string;
  frameRef: RefObject<HTMLIFrameElement | null>;
}) {
  const shellRef = useRef<HTMLDivElement>(null);
  const [full, setFull] = useState(false);

  useEffect(() => {
    const sync = () => setFull(document.fullscreenElement === shellRef.current);
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);

  function toggleFull() {
    const node = shellRef.current;
    if (!node) return;
    if (document.fullscreenElement === node) void document.exitFullscreen();
    else void node.requestFullscreen();
  }

  return (
    <div>
      <div ref={shellRef} className={full ? "flex h-full flex-col bg-black" : "bg-black"}>
        <div className={full ? "relative min-h-0 flex-1" : "relative aspect-video w-full"}>
          <iframe
            ref={frameRef}
            title={title}
            src={src}
            className="absolute inset-0 h-full w-full border-0"
            referrerPolicy="strict-origin-when-cross-origin"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
            allowFullScreen
          />
        </div>
        <PlaybackBar
          play={{ current: 0, duration: 0, paused: false, muted: true, volume: 0, live: true }}
          full={full}
          showTransport={false}
          onToggle={() => undefined}
          onSeek={() => undefined}
          onVolume={() => undefined}
          onFullscreen={toggleFull}
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white px-4 py-3">
        <p className="text-sm leading-6 text-[#6d6d6d]">{note}</p>
        <a href={openUrl} target="_blank" rel="noreferrer" className="shrink-0 border border-[#111111] px-3 py-1.5 text-xs tracking-[0.12em]">
          {openLabel}
        </a>
      </div>
    </div>
  );
}

function autoplaySrc(src: string, chromeless: boolean) {
  try {
    const url = new URL(src);
    const id = url.pathname.match(/\/embed\/([\w-]{6,})/)?.[1];
    const host = url.hostname.replace(/^www\./, "");
    if (!id || (host !== "youtube.com" && host !== "youtube-nocookie.com")) return src;
    url.searchParams.set("autoplay", "1");
    url.searchParams.set("mute", "1");
    url.searchParams.set("loop", "1");
    url.searchParams.set("playlist", id);
    url.searchParams.set("playsinline", "1");
    url.searchParams.set("enablejsapi", "1");
    url.searchParams.set("rel", "0");
    url.searchParams.set("iv_load_policy", "3");
    url.searchParams.set("cc_load_policy", "0");
    url.searchParams.set("controls", chromeless ? "0" : "1");
    url.searchParams.set("fs", chromeless ? "0" : "1");
    return url.toString();
  } catch {
    return src;
  }
}

type PlayState = {
  current: number;
  duration: number;
  paused: boolean;
  muted: boolean;
  volume: number;
  live: boolean;
};

function MediaStage({ kind, src, title }: { kind: "file" | "youtube"; src: string; title: string }) {
  const shellRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [full, setFull] = useState(false);
  const [chromeless, setChromeless] = useState(false);
  const [captions, setCaptions] = useState(false);
  const frameSrc = kind === "youtube" ? autoplaySrc(src, chromeless) : src;
  const play = usePlayback(kind, frameSrc, videoRef, frameRef);

  useEffect(() => {
    setCaptions(false);
  }, [frameSrc]);

  function toggleCaptions() {
    const next = !captions;
    setCaptions(next);
    commandYouTube(frameRef.current, next ? "loadModule" : "unloadModule", ["captions"]);
  }

  useEffect(() => {
    if (kind !== "youtube") return;
    const media = window.matchMedia("(min-width: 640px)");
    const sync = () => setChromeless(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, [kind]);

  useEffect(() => {
    const sync = () => setFull(document.fullscreenElement === shellRef.current);
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);

  function toggleFull() {
    const node = shellRef.current;
    if (!node) return;
    if (document.fullscreenElement === node) void document.exitFullscreen();
    else void node.requestFullscreen();
  }

  return (
    <div ref={shellRef} className={full ? "flex h-full flex-col bg-black" : "bg-black"}>
      <div className={full ? "relative min-h-0 flex-1" : "relative aspect-video w-full"}>
        {kind === "file" ? (
          <video
            key={src}
            ref={(node) => {
              videoRef.current = node;
              primeMuted(node);
              silenceCaptions(node);
            }}
            src={src}
            autoPlay
            loop
            playsInline
            onPlay={(event) => {
              primeMuted(event.currentTarget);
              silenceCaptions(event.currentTarget);
            }}
            onLoadedMetadata={(event) => silenceCaptions(event.currentTarget)}
            className="absolute inset-0 h-full w-full bg-black"
          />
        ) : (
          <iframe
            key={frameSrc}
            ref={frameRef}
            title={title}
            src={frameSrc}
            className="absolute inset-0 h-full w-full border-0"
            referrerPolicy="strict-origin-when-cross-origin"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
            allowFullScreen
            onLoad={() => listenYouTube(frameRef.current)}
          />
        )}
      </div>
      <PlaybackBar
        play={play}
        full={full}
        onToggle={() => togglePlayback(kind, videoRef.current, frameRef.current, play.paused)}
        allowSeek={kind === "file" && !play.live}
        onSeek={(value) => seekPlayback(kind, videoRef.current, frameRef.current, value)}
        onSkip={(delta) => skipFile(videoRef.current, delta)}
        onVolume={(value) => volumePlayback(kind, videoRef.current, frameRef.current, value)}
        captions={kind === "youtube" ? captions : undefined}
        onCaptions={toggleCaptions}
        onFullscreen={toggleFull}
      />
    </div>
  );
}

function PlaybackBar({
  className = "",
  play,
  full,
  showTransport = true,
  onToggle,
  allowSeek = false,
  onSeek,
  onSkip,
  onVolume,
  captions,
  onCaptions,
  onFullscreen,
}: {
  className?: string;
  play: PlayState;
  full: boolean;
  showTransport?: boolean;
  allowSeek?: boolean;
  onToggle: () => void;
  onSeek: (value: number) => void;
  onSkip?: (delta: number) => void;
  onVolume: (value: number) => void;
  captions?: boolean;
  onCaptions?: () => void;
  onFullscreen: () => void;
}) {
  const { t } = useLocale();
  const quiet = play.muted || play.volume === 0;
  const held = useRef(1);
  if (!quiet && play.volume > 0) held.current = play.volume;
  return (
    <div className={`flex items-center gap-1.5 bg-[#111111] px-2 py-2 text-[11px] text-white sm:gap-3 sm:px-3 ${className}`}>
      {showTransport ? (
        <button type="button" onClick={onToggle} className="inline-flex h-7 w-7 shrink-0 items-center justify-center" aria-label={play.paused ? t.player.play : t.player.pause}>
          {play.paused ? <PlayIcon /> : <PauseIcon />}
        </button>
      ) : null}
      {play.live ? (
        <span className="min-w-0 flex-1 text-[11px] tracking-[0.16em]">{t.player.liveNow}</span>
      ) : (
        <Timeline play={play} allowSeek={allowSeek} onSeek={onSeek} onSkip={onSkip} />
      )}
      {showTransport ? (
        <>
          <button type="button" onClick={() => onVolume(quiet ? held.current || 1 : 0)} className="inline-flex h-7 w-7 shrink-0 items-center justify-center" aria-label={quiet ? t.player.soundOn : t.player.soundOff}>
            {quiet ? <MutedIcon /> : <SoundIcon />}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={quiet ? 0 : play.volume}
            onChange={(event) => onVolume(Number(event.target.value))}
            aria-label={t.player.volume}
            className="hidden h-1 w-16 shrink-0 accent-white sm:block"
          />
        </>
      ) : null}
      {captions !== undefined ? (
        <button
          type="button"
          onClick={onCaptions}
          aria-pressed={captions}
          aria-label={captions ? t.player.captionsOff : t.player.captionsOn}
          className={`inline-flex h-7 shrink-0 items-center justify-center border px-1.5 text-[10px] font-semibold tracking-wide ${captions ? "border-white bg-white text-[#111111]" : "border-white/60 text-white"}`}
        >
          CC
        </button>
      ) : null}
      <button type="button" onClick={onFullscreen} className="inline-flex h-7 w-7 shrink-0 items-center justify-center" aria-label={full ? t.player.exitFullscreen : t.player.fullscreen}>
        {full ? <ExitFullIcon /> : <FullIcon />}
      </button>
    </div>
  );
}

function Timeline({
  play,
  allowSeek,
  onSeek,
  onSkip,
}: {
  play: PlayState;
  allowSeek: boolean;
  onSeek: (value: number) => void;
  onSkip?: (delta: number) => void;
}) {
  const { t } = useLocale();
  const span = play.duration > 0 ? play.duration : 0;
  const progress = span > 0 ? Math.min(100, (play.current / span) * 100) : 0;
  return (
    <>
      {allowSeek ? (
        <button type="button" onClick={() => onSkip?.(-10)} className="hidden shrink-0 px-1 text-[11px] tracking-wide sm:inline" aria-label={t.player.skipBack}>
          -10
        </button>
      ) : null}
      <span className="shrink-0 whitespace-nowrap tabular-nums text-[#d0d0d0] sm:w-14">{clock(play.current)}</span>
      {allowSeek ? (
        <input
          type="range"
          min={0}
          max={span}
          step={0.1}
          value={Math.min(play.current, span)}
          onChange={(event) => onSeek(Number(event.target.value))}
          aria-label={t.player.seek}
          className="h-1 min-w-0 flex-1 accent-white"
        />
      ) : (
        <span className="relative h-1 min-w-0 flex-1 bg-white/25" aria-hidden="true">
          <span className="absolute inset-y-0 left-0 bg-white" style={{ width: `${progress}%` }} />
        </span>
      )}
      <span className="shrink-0 whitespace-nowrap text-right tabular-nums text-[#d0d0d0] sm:w-14">{clock(play.duration)}</span>
      {allowSeek ? (
        <button type="button" onClick={() => onSkip?.(10)} className="hidden shrink-0 px-1 text-[11px] tracking-wide sm:inline" aria-label={t.player.skipForward}>
          +10
        </button>
      ) : null}
    </>
  );
}

function PlayIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4" aria-hidden="true">
      <path d="M4 2.5v11l10-5.5-10-5.5Z" fill="currentColor" />
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4" aria-hidden="true">
      <path d="M3 2h3.5v12H3V2Zm6.5 0H13v12H9.5V2Z" fill="currentColor" />
    </svg>
  );
}

function SoundIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4" aria-hidden="true">
      <path d="M2 6h2.5L8 3.5v9L4.5 10H2V6Z" fill="currentColor" />
      <path d="M10 6.2a2.8 2.8 0 0 1 0 3.6M11.6 4.4a5.2 5.2 0 0 1 0 7.2" fill="none" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}

function MutedIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4" aria-hidden="true">
      <path d="M2 6h2.5L8 3.5v9L4.5 10H2V6Z" fill="currentColor" />
      <path d="M10.2 6.2 14 10M14 6.2l-3.8 3.8" fill="none" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}

function FullIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4" aria-hidden="true">
      <path d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4" fill="none" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

function ExitFullIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4" aria-hidden="true">
      <path d="M6 2v4H2M10 2v4h4M14 10h-4v4M2 10h4v4" fill="none" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

function usePlayback(
  kind: "file" | "youtube",
  src: string,
  videoRef: RefObject<HTMLVideoElement | null>,
  frameRef: RefObject<HTMLIFrameElement | null>,
) {
  const [play, setPlay] = useState<PlayState>({ current: 0, duration: 0, paused: false, muted: true, volume: 1, live: false });

  useEffect(() => {
    if (kind !== "file") return;
    const node = videoRef.current;
    if (!node) return;
    const sync = () => {
      setPlay({
        current: node.currentTime || 0,
        duration: Number.isFinite(node.duration) ? node.duration : 0,
        paused: node.paused,
        muted: node.muted || node.volume === 0,
        volume: node.volume,
        live: node.duration === Infinity,
      });
    };
    sync();
    node.addEventListener("timeupdate", sync);
    node.addEventListener("durationchange", sync);
    node.addEventListener("play", sync);
    node.addEventListener("pause", sync);
    node.addEventListener("volumechange", sync);
    node.addEventListener("loadedmetadata", sync);
    return () => {
      node.removeEventListener("timeupdate", sync);
      node.removeEventListener("durationchange", sync);
      node.removeEventListener("play", sync);
      node.removeEventListener("pause", sync);
      node.removeEventListener("volumechange", sync);
      node.removeEventListener("loadedmetadata", sync);
    };
  }, [kind, src, videoRef]);

  useEffect(() => {
    if (kind !== "youtube") return;
    const poll = window.setInterval(() => {
      const frame = frameRef.current;
      listenYouTube(frame);
      commandYouTube(frame, "getCurrentTime");
      commandYouTube(frame, "getDuration");
      commandYouTube(frame, "getPlayerState");
      commandYouTube(frame, "isMuted");
      commandYouTube(frame, "getVolume");
      commandYouTube(frame, "getVideoData");
    }, 500);
    function onMessage(event: MessageEvent) {
      if (event.source !== frameRef.current?.contentWindow) return;
      const data = readYouTubeMessage(event.data);
      if (!data?.info || typeof data.info !== "object") return;
      const info = data.info;
      const videoData = info.videoData;
      const reportedLive =
        typeof videoData === "object" &&
        videoData !== null &&
        ("isLive" in videoData ? Boolean(videoData.isLive) : "isLiveContent" in videoData ? Boolean(videoData.isLiveContent) : false);
      setPlay((current) => {
        const duration = numberOr(info.duration, current.duration);
        const state = typeof info.playerState === "number" ? info.playerState : null;
        const started = state !== null && state !== -1;
        const elapsed = numberOr(info.currentTime, current.current);
        const live =
          reportedLive ||
          (typeof info.duration === "number" && info.duration === 0 && elapsed > 15 && started);
        return {
          current: numberOr(info.currentTime, current.current),
          duration: live ? 0 : duration,
          paused: state !== null ? state !== 1 : current.paused,
          muted: typeof info.muted === "boolean" ? info.muted : current.muted,
          volume: typeof info.volume === "number" ? info.volume / 100 : current.volume,
          live,
        };
      });
    }
    window.addEventListener("message", onMessage);
    return () => {
      window.clearInterval(poll);
      window.removeEventListener("message", onMessage);
    };
  }, [kind, src, frameRef]);

  return play;
}

function togglePlayback(kind: "file" | "youtube", video: HTMLVideoElement | null, frame: HTMLIFrameElement | null, paused: boolean) {
  if (kind === "file") {
    if (!video) return;
    if (video.paused) void video.play();
    else video.pause();
    return;
  }
  commandYouTube(frame, paused ? "playVideo" : "pauseVideo");
}

function seekPlayback(kind: "file" | "youtube", video: HTMLVideoElement | null, frame: HTMLIFrameElement | null, value: number) {
  if (kind === "file") {
    if (video) video.currentTime = value;
    return;
  }
  void frame;
}

function skipFile(video: HTMLVideoElement | null, delta: number) {
  if (!video) return;
  const duration = Number.isFinite(video.duration) ? video.duration : video.currentTime + Math.abs(delta);
  video.currentTime = Math.min(Math.max(0, video.currentTime + delta), duration);
}

function volumePlayback(kind: "file" | "youtube", video: HTMLVideoElement | null, frame: HTMLIFrameElement | null, value: number) {
  if (kind === "file") {
    if (!video) return;
    if (value === 0) {
      video.muted = true;
    } else {
      video.dataset.userSound = "1";
      video.muted = false;
      video.volume = value;
    }
    return;
  }
  if (value === 0) commandYouTube(frame, "mute");
  else {
    commandYouTube(frame, "unMute");
    commandYouTube(frame, "setVolume", [Math.round(value * 100)]);
  }
}

function commandYouTube(frame: HTMLIFrameElement | null, func: string, args: unknown[] = []) {
  frame?.contentWindow?.postMessage(JSON.stringify({ event: "command", func, args }), "*");
}

function listenYouTube(frame: HTMLIFrameElement | null) {
  frame?.contentWindow?.postMessage(JSON.stringify({ event: "listening", id: "home-player" }), "*");
}

function readYouTubeMessage(data: unknown) {
  const parsed = typeof data === "string" ? safeJson(data) : data;
  if (!parsed || typeof parsed !== "object") return null;
  return parsed as { event?: string; info?: Record<string, unknown> };
}

function safeJson(value: string) {
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return null;
  }
}

function numberOr(value: unknown, fallback: number) {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function clock(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const whole = Math.floor(seconds);
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor((whole % 3600) / 60);
  const remain = whole % 60;
  const sec = String(remain).padStart(2, "0");
  if (hours > 0) return `${hours}:${String(minutes).padStart(2, "0")}:${sec}`;
  return `${minutes}:${sec}`;
}

function EmptyStage({ text }: { text: string }) {
  return (
    <div className="aspect-video w-full">
      <Placeholder label={text} />
    </div>
  );
}

function FallbackStage({ text, openUrl }: { text: string; openUrl?: string }) {
  const { t } = useLocale();
  return (
    <div className="flex aspect-video flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="max-w-md text-sm leading-6 text-[#6d6d6d]">{text}</p>
      {openUrl ? (
        <a href={openUrl} target="_blank" rel="noreferrer" className="bg-[#111111] px-4 py-2 text-xs tracking-[0.12em] text-white">
          {t.player.openExternal}
        </a>
      ) : null}
    </div>
  );
}
