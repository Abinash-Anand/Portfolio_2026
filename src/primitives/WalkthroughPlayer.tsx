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

export function WalkthroughPlayer({ video, label, captionsLabel }: { video: WalkthroughVideo; label: string; captionsLabel: string }) {
  const [started, setStarted] = useState(false);
  const player = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (!started) return;
    void player.current?.play().catch(() => { /* the visitor can press play in the controls */ });
    // One frame later, so focus lands on the player after the overlay has handled the press.
    const frame = requestAnimationFrame(() => player.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [started]);
  const ratio = { "--walkthrough-ratio": `${video.width} / ${video.height}` } as CSSProperties;
  return (
    <section className="walkthrough" aria-label={label}>
      <h3 className="visually-hidden">{label}</h3>
      <div className="walkthrough-frame" style={ratio}>
        {started ? (
          <video ref={player} className="walkthrough-video" src={video.src} poster={video.poster} controls playsInline preload="auto" aria-label={video.alt}
            controlsList="nodownload noremoteplayback" crossOrigin={video.captions && crossOrigin(video.captions) ? "anonymous" : undefined}>
            {video.captions && <track kind="captions" src={video.captions} label={captionsLabel} />}
          </video>
        ) : (
          <button type="button" className="walkthrough-start" onClick={() => setStarted(true)}>
            <img className="walkthrough-poster" src={video.poster} alt="" width={video.width} height={video.height} loading="lazy" decoding="async" />
            {/* One labelled action, with the length when it was recorded at upload. */}
            <span className="walkthrough-cta"><span className="walkthrough-play" aria-hidden="true" />{video.seconds ? `${label} · ${clock(video.seconds)}` : label}</span>
            <span className="visually-hidden">{`: ${video.alt}`}</span>
          </button>
        )}
      </div>
    </section>
  );
}
