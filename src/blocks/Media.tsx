import type { MediaRef } from "../app/domain/portfolioData.ts";

// One image or video (docs/redesign/MEDIA.md). Images reserve their space (width/height) and load lazily unless they
// are the first thing on screen. An uploaded image is served from /media/ (the build copies it there). Videos arrive
// with task D.5; until then a video shows its poster.

export const mediaSrc = (media: MediaRef) => (media.kind === "video" ? media.poster : media.src ?? (media.asset ? `/media/${media.asset.filename}` : ""));

export function Media({ media, eager = false, className }: { media: MediaRef; eager?: boolean; className?: string }) {
  return <img className={className} src={mediaSrc(media)} alt={media.alt} width={media.width} height={media.height} loading={eager ? "eager" : "lazy"} decoding="async" />;
}
