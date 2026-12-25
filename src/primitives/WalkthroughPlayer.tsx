import { useEffect, useRef, useState, type CSSProperties } from "react";

// "Watch the walkthrough" (walkthrough video, 2026-12-07): a demo of up to 2 minutes on the case study or event page.
// It is the cover's visual when present (the preview loop then stays on the rows). Poster first; nothing is downloaded until the visitor presses play (preload none, no src before). Then the native
// player takes over with its own controls (keyboard included) and focus moves to it. Never autoplays, never loops.
// Optional WebVTT captions as a track the viewer can turn on; a captions file on another host needs CORS on both files
// (docs/redesign/MEDIA.md). The section's heading and the captions' name come from the content labels.

export type WalkthroughVideo = { readonly src: string; readonly poster: string; readonly alt: string; readonly width: number; readonly height: number; readonly captions?: string; readonly seconds?: number };

/** 100 → "1:40". */
export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, "0")}`;

const crossOrigin = (url: string) => typeof location !== "undefined" && /^https:/.test(url) && new URL(url).origin !== location.origin;

export type WalkthroughChapterView = { readonly at: number; readonly label: string };

export function WalkthroughPlayer({ video, label, captionsLabel, chapters = [], chaptersLabel }: { video: WalkthroughVideo; label: string; captionsLabel: string; chapters?: readonly WalkthroughChapterView[]; chaptersLabel?: string }) {
  const [started, setStarted] = useState(false);
  const [time, setTime] = useState(0);
  const player = useRef<HTMLVideoElement>(null);
  // A chapter chosen before the video exists: applied once it knows its length.
  const pending = useRef<number | null>(null);
  const ordered = [...chapters].sort((a, b) => a.at - b.at);
  useEffect(() => {
    if (!started) return;
    const video = player.current;
    const seek = () => { if (video && pending.current !== null) { video.currentTime = pending.current; pending.current = null; } };
    if (video && video.readyState >= 1) seek(); else video?.addEventListener("loadedmetadata", seek, { once: true });
    void video?.play().catch(() => { /* the visitor can press play in the controls */ });
    // One frame later, so focus lands on the player after the overlay has handled the press.
    const frame = requestAnimationFrame(() => video?.focus());
    return () => { cancelAnimationFrame(frame); video?.removeEventListener("loadedmetadata", seek); };
  }, [started]);
  const jump = (at: number) => {
    const video = player.current;
    if (!started || !video) { pending.current = at; setTime(at); setStarted(true); return; }
    video.currentTime = at;
    setTime(at);
    void video.play().catch(() => {});
  };
  // The chapter playing now: the last one that has started.
  const current = ordered.reduce((found, chapter, index) => (chapter.at <= time + 0.25 ? index : found), -1);
  const ratio = { "--walkthrough-ratio": `${video.width} / ${video.height}` } as CSSProperties;
  return (
    <section className="walkthrough" aria-label={label}>
      <h3 className="visually-hidden">{label}</h3>
      <div className="walkthrough-frame" style={ratio}>
        {started ? (
          <video ref={player} className="walkthrough-video" src={video.src} poster={video.poster} controls playsInline preload="auto" aria-label={video.alt}
            controlsList="nodownload noremoteplayback" crossOrigin={video.captions && crossOrigin(video.captions) ? "anonymous" : undefined}
            onTimeUpdate={ordered.length ? (event) => setTime(event.currentTarget.currentTime) : undefined}>
            {video.captions && <track kind="captions" src={video.captions} label={captionsLabel} />}
          </video>
        ) : (
          <button type="button" className="walkthrough-start" onClick={() => setStarted(true)}>
            <img className="walkthrough-poster" src={video.poster} alt="" width={video.width} height={video.height} loading="lazy" decoding="async" />
            {/* One labelled action, with the length when it was recorded at upload. */}
            {/* In the frame's corner, so it never covers the middle of the poster (often the app's own heading). */}
            <span className="walkthrough-cta"><span className="walkthrough-play" aria-hidden="true" />{video.seconds ? `${label} · ${clock(video.seconds)}` : label}</span>
          </button>
        )}
      </div>
      {ordered.length > 0 && (
        <ol className="walkthrough-chapters" aria-label={chaptersLabel}>
          {ordered.map((chapter, index) => (
            <li key={`${chapter.at}-${chapter.label}`}>
              <button type="button" aria-current={started && index === current ? "true" : undefined} onClick={() => jump(chapter.at)}>
                <span className="walkthrough-chapter-at">{clock(chapter.at)}</span>{chapter.label}
              </button>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
