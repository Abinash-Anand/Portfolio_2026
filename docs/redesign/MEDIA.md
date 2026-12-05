# Media: images and videos (redesign task D.1)

Owner decisions this design follows: images are stored like the CV (PostgreSQL, copied into the site at build); video
lives in **Cloudflare R2** behind the owner's own domain; **compression happens in the dashboard, in the owner's
browser**, so the API never handles a large video; videos are for viewing (no download button).

## 1. Content model

One reference type for every place media appears, validated by the shared schema (`src/schema/content.ts`).

```ts
type MediaRef =
  | { kind: "image"; src: string; alt: string; width: number; height: number }
  | { kind: "video"; src: string; poster: string; alt: string; width: number; height: number; captions?: string };
```

- `src`: a site path (`/media/<file>`, copied in at build) or an `https` URL (R2 custom domain for video).
- `alt` is required. For video it describes what the clip shows (the preview is silent, so no audio description).
- `poster` (video): an image `src`; shown first, and the only thing shown under reduced motion or Save-Data.
- `captions` (video, optional): a WebVTT `src`, for demo videos with speech.
- `width`/`height`: intrinsic size, so the layout reserves space (no shift when media loads).

Where it is used:

| Field | Shown in |
| --- | --- |
| `project.metadata.media` (`MediaRef`, optional) | floating preview card, case-study cover |
| `event.media` (`MediaRef`, optional) | floating preview card, event cover |
| `event.moments[].media` (`MediaRef`, optional) | the moment's plane in the stack (photo variant) and its chapter |

## 2. Images (task D.3)

- **Upload** in the dashboard, on the field itself. The browser decodes the file and re-encodes it with a canvas to
  WebP at most 1600 px wide (quality 0.82) before upload, so phone photos of 5–12 MB become a few hundred KB. The
  original never leaves the computer.
- **API**: the existing asset upload (`POST /admin/assets`) accepts `image/webp` too, checked by its signature bytes
  (RIFF…WEBP), ≤ 5 MB, stored in the `assets` table (migration relaxes the PDF-only checks). Only assets referenced by
  the published snapshot are served to the build (`GET /api/public/assets/:id`, build token), as for the CV.
- **Build** (`scripts/build-content.ts`): every referenced image asset is downloaded, checked against its SHA-256 and
  size, and written to `public/media/<sha8>-<name>.webp`; the snapshot's `src` is rewritten to that path.
- **Site**: `<img loading="lazy" decoding="async" width height alt>`; the cover image is not lazy.

## 3. Video (tasks D.4, D.5)

- **Storage**: one private R2 bucket, objects public only through the owner's custom domain (e.g.
  `media.<domain>`), never `r2.dev`. Object keys: `video/<sha256>.mp4`, `poster/<sha256>.webp` (immutable, cached
  for a year).
- **Upload path**: the dashboard asks the API for a **signed PUT URL** (`POST /admin/media/uploads` with type, size and
  SHA-256); the API signs an S3-compatible presigned URL (AWS Signature V4, 10 minutes, exact content length and type)
  and the browser uploads straight to R2. The API never receives the video.
- **API configuration** (Render, all secret, owner task D.2): `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`,
  `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `MEDIA_PUBLIC_BASE` (`https://media.<domain>`). Without them the dashboard
  hides video upload and says why. The dashboard CSP allows `connect-src https://*.r2.cloudflarestorage.com`, `media-src blob:` (the
  compressor reads the local file) and `img-src https:` (posters on the media domain).
- **Compression in the browser** (WebCodecs `VideoEncoder` + an MP4 muxer, dashboard bundle only):
  - preview clip: trim to ≤ 6 s, scale to 720p, 30 fps, no audio, H.264 ~1.5 Mbit/s → about 1–2 MB;
  - demo video: ≤ 2 min, 1080p, H.264 ~4 Mbit/s, audio optional → about 20–40 MB;
  - poster: the first frame (or a chosen frame) as WebP;
  - the dashboard shows the result size before upload; browsers without WebCodecs H.264 encoding (older Firefox,
    Safari before 17) are told to use Chrome or Edge on a laptop.
- **Site** (D.5): `<video muted loop playsinline preload="none" poster>`; playback starts when the video is in view
  (IntersectionObserver) and pauses when it leaves; never autoplays with reduced motion or `Save-Data` (the poster
  stays); `controlsList="nodownload"`, no context menu. Previews never have sound. Covers and chapters show the
  browser's controls so a loop can be paused (WCAG 2.2.2); the planes of the moments stack show the poster only.

## 4. Performance rules

- No media code in the first page load: preview video playback lives in the lazily loaded chunks or a tiny observer.
- Preview video ≤ 2 MB; images lazy below the fold; intrinsic sizes always set.
- `pnpm ux:check` must stay at 0 long tasks and within the JS budget.

## 5. What the owner sets up (D.2)

1. Domain on Cloudflare; R2 enabled; a bucket; a custom domain connected to the bucket.
2. An R2 API token with Object Read & Write on that bucket only.
3. The five variables above in Render.
4. CORS on the bucket: allow `PUT` from the site origin with `Content-Type` and `Content-Length` headers.
