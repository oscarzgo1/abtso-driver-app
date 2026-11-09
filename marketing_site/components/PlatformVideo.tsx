"use client";

import { useRef, useState } from "react";
import { ArrowRight, Loader2, Pause, Play, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { Button } from "./Button";
import { REQUEST_ACCESS_PATH } from "@/lib/config";
import { TRIAL_CTA } from "@/lib/pricing";

/** The 15 second platform overview (Marketing/04_Content/Video/2026-10-07_Platform-Overview-15s).
 *
 * Built so that pressing play starts the picture immediately:
 *  - The <video> is in the page from the first byte of HTML with preload="auto",
 *    so the browser starts buffering it while the visitor is still reading the
 *    sections above; it is never created or fetched on click.
 *  - The file is a faststart MP4 (index at the front, 3.5 MB), so playback can
 *    begin after the first few hundred KB even if the rest is still arriving,
 *    and it is served immutable (see next.config.ts) so a repeat visit comes
 *    straight from cache. Immutable means a changed video MUST get a new file
 *    name (v2, v3...), never the old one.
 *  - play() is called synchronously inside the click handler. That is also
 *    what lets the music start unmuted: browsers only allow sound after a
 *    click or tap, and every way into playback here (the big button, the
 *    scene buttons, the controls) is one.
 *  - The poster is a real frame from the video, so there is no blank box.
 *
 * The video has a music track (no voiceover) and nothing in it depends on the
 * sound, so it still works with the volume off; there is a mute button. */

const SRC = "/video/platform-overview-15s-v2.mp4";
const POSTER = "/video/platform-overview-15s-poster.jpg";
const DURATION = 15;

/** Start of each scene in the video, with a moment of settle time after the transition. */
const CHAPTERS = [
  { label: "The costs", t: 0 },
  { label: "Dispatch board", t: 2.3 },
  { label: "Live map", t: 4.7 },
  { label: "Alerts", t: 6.6 },
  { label: "Driver app", t: 8.3 },
  { label: "Payroll", t: 10.4 },
  { label: "Compliance", t: 12 },
] as const;

const fmt = (s: number) => `0:${String(Math.min(DURATION, Math.floor(s))).padStart(2, "0")}`;

export function PlatformVideo() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const [muted, setMuted] = useState(false);
  const [time, setTime] = useState(0);

  const play = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.ended) v.currentTime = 0;
    void v.play().catch(() => setPlaying(false));
  };
  const toggle = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused || v.ended) play();
    else v.pause();
  };
  const toggleMute = () => {
    const v = videoRef.current;
    if (v) v.muted = !v.muted;
  };
  const seek = (t: number) => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = t;
    setTime(t);
    if (v.paused) play();
  };

  const activeChapter = CHAPTERS.reduce((acc, c, i) => (time + 0.05 >= c.t ? i : acc), 0);

  return (
    <div className="flex w-full flex-col items-center gap-8">
      <div className="group relative aspect-video w-full max-w-5xl overflow-hidden rounded-3xl border border-border bg-charcoal shadow-2xl shadow-charcoal/20">
        <video
          ref={videoRef}
          src={SRC}
          poster={POSTER}
          preload="auto"
          playsInline
          aria-label="15 second overview of the Tachyo platform with music: dispatch board, live map, alerts, driver app, payroll and compliance."
          className="absolute inset-0 h-full w-full cursor-pointer object-cover"
          onClick={toggle}
          onPlay={() => {
            setStarted(true);
            setPlaying(true);
            setEnded(false);
          }}
          onPause={() => setPlaying(false)}
          onEnded={() => {
            setPlaying(false);
            setEnded(true);
            setTime(DURATION);
          }}
          onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
          onVolumeChange={(e) => setMuted(e.currentTarget.muted)}
          onWaiting={() => setBuffering(true)}
          onPlaying={() => setBuffering(false)}
          onCanPlay={() => setBuffering(false)}
        />

        {/* Buffering spinner: only appears if playback genuinely stalls on a slow connection. */}
        {buffering && started && !ended && (
          <div aria-hidden className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <Loader2 size={44} className="animate-spin text-white/90 motion-reduce:animate-none" />
          </div>
        )}

        {/* Before the first play: the whole frame is the play button. */}
        {!started && (
          <button
            type="button"
            onClick={play}
            aria-label="Play the 15 second platform overview"
            className="absolute inset-0 flex items-center justify-center bg-gradient-to-t from-black/45 via-transparent to-transparent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-white/70"
          >
            <span className="relative flex h-24 w-24 items-center justify-center sm:h-28 sm:w-28">
              <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-brand-red/40 motion-reduce:animate-none" />
              <span className="relative flex h-full w-full items-center justify-center rounded-full bg-brand-red text-white shadow-2xl shadow-black/50 transition-transform duration-200 group-hover:scale-105">
                <Play size={40} fill="currentColor" className="ml-1.5" />
              </span>
            </span>
            <span className="absolute bottom-5 left-5 rounded-full bg-black/60 px-4 py-1.5 text-xs font-bold uppercase tracking-wide text-white backdrop-blur-sm">
              15 sec · sound on
            </span>
          </button>
        )}

        {/* After the last frame: replay, or turn the viewer into a lead. */}
        {ended && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-5 bg-charcoal/80 px-6 text-center backdrop-blur-sm">
            <p className="text-2xl font-black tracking-tight text-white sm:text-3xl">Want to see it on your own fleet?</p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Button href={REQUEST_ACCESS_PATH} size="lg">
                {TRIAL_CTA} <ArrowRight size={18} />
              </Button>
              <button
                type="button"
                onClick={play}
                className="inline-flex items-center gap-2 rounded-lg border border-white/30 px-7 py-3.5 text-base font-bold text-white transition-colors hover:border-white hover:bg-white/10"
              >
                <RotateCcw size={18} /> Watch again
              </button>
            </div>
          </div>
        )}

        {/* Controls: always visible while paused, on hover or keyboard focus while playing. */}
        {started && !ended && (
          <div
            className={`absolute inset-x-0 bottom-0 flex items-center gap-3 bg-gradient-to-t from-black/75 to-transparent px-4 pb-3 pt-10 transition-opacity duration-200 focus-within:opacity-100 ${
              playing ? "opacity-0 group-hover:opacity-100" : "opacity-100"
            }`}
          >
            <button
              type="button"
              onClick={toggle}
              aria-label={playing ? "Pause" : "Play"}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25"
            >
              {playing ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" className="ml-0.5" />}
            </button>
            <input
              type="range"
              aria-label="Seek"
              min={0}
              max={DURATION}
              step={0.05}
              value={time}
              onChange={(e) => seek(Number(e.target.value))}
              className="h-1 w-full cursor-pointer accent-brand-red"
            />
            <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-white/90">
              {fmt(time)} / {fmt(DURATION)}
            </span>
            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? "Turn sound on" : "Mute"}
              aria-pressed={muted}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25"
            >
              {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
            </button>
          </div>
        )}

        {/* Thin progress line, visible whenever the controls aren't. */}
        {started && !ended && playing && (
          <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px] bg-white/15 group-hover:opacity-0">
            <div className="h-full bg-brand-red transition-[width] duration-300 ease-linear" style={{ width: `${(time / DURATION) * 100}%` }} />
          </div>
        )}
      </div>

      {/* Scene chapters: jump straight to any part (seeking inside the buffered video is instant). */}
      <nav aria-label="Jump to a scene in the video" className="flex w-full max-w-5xl flex-wrap justify-center gap-2">
        {CHAPTERS.map((c, i) => {
          const active = started && !ended && i === activeChapter;
          return (
            <button
              key={c.label}
              type="button"
              onClick={() => seek(c.t)}
              aria-current={active ? "true" : undefined}
              className={`rounded-full border px-4 py-2 text-xs font-bold transition-colors ${
                active
                  ? "border-brand-red bg-brand-red text-white"
                  : "border-border bg-white text-charcoal-mid hover:border-charcoal/30 hover:text-charcoal"
              }`}
            >
              {c.label}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
