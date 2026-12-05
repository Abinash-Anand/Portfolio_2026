import { useEffect, useRef } from "react";
import type { MediaRef } from "../app/domain/portfolioData.ts";

// One image or video (docs/redesign/MEDIA.md). Media reserves its space (width/height). Images load lazily unless they
// are the first thing on screen; an uploaded image is served from /media/ (the build copies it there).
// Videos are silent loops: the poster first, playback only while on screen, never with reduced motion or Save-Data
// (the poster stays), no download button or context menu. `still` shows only the poster (small or interactive
// places); `decorative` leaves it unnamed (it repeats media named nearby); `controls` adds the browser's controls so
// a long clip can be paused (WCAG 2.2.2).

export const mediaSrc = (media: MediaRef) => (media.kind === "video" ? media.poster : media.src ?? (media.asset ? `/media/${media.asset.filename}` : ""));

const holdStill = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches || Boolean((navigator as { connection?: { saveData?: boolean } }).connection?.saveData);

function Video({ media, className, controls }: { media: Extract<MediaRef, { kind: "video" }>; className?: string; controls: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = ref.current;
    if (!video || holdStill() || typeof IntersectionObserver === "undefined") return;
    video.muted = true;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) void video.play().catch(() => {});
      else video.pause();
    }, { threshold: 0.25 });
    observer.observe(video);
    return () => { observer.disconnect(); video.pause(); };
  }, [media.src]);
  return (
    <video ref={ref} className={className} src={media.src} poster={media.poster} width={media.width} height={media.height} aria-label={media.alt}
      muted loop playsInline preload="none" controls={controls} controlsList="nodownload noremoteplayback" disablePictureInPicture onContextMenu={(event) => event.preventDefault()}>
      {media.captions && <track kind="captions" src={media.captions} default />}
    </video>
  );
}

export function Media({ media, eager = false, still = false, decorative = false, controls = false, className }: { media: MediaRef; eager?: boolean; still?: boolean; decorative?: boolean; controls?: boolean; className?: string }) {
  if (media.kind === "video" && !still) return <Video media={media} className={className} controls={controls} />;
  return <img className={className} src={mediaSrc(media)} alt={decorative ? "" : media.alt} width={media.width} height={media.height} loading={eager ? "eager" : "lazy"} decoding="async" />;
}
