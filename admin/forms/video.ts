import { ArrayBufferTarget, Muxer } from "mp4-muxer";
import { api } from "../api";

// Video compression in the owner's browser (docs/redesign/MEDIA.md §3): a phone clip is played in a hidden <video>,
// each frame is scaled on a canvas and re-encoded with WebCodecs (H.264, or VP9 where H.264 encoding is missing), and
// written to an MP4. The first frame becomes the WebP poster. Then both go straight to R2 through signed URLs.

export const VIDEO_PRESETS = {
  preview: { label: "Preview clip (up to 6 s, 720p, silent)", maxHeight: 720, maxSeconds: 6, bitrate: 1_500_000 },
  demo: { label: "Demo video (up to 2 min, 1080p, silent)", maxHeight: 1080, maxSeconds: 120, bitrate: 4_000_000 },
} as const;
export type VideoPreset = keyof typeof VIDEO_PRESETS;

const CODECS = [
  { codec: "avc1.640028", muxer: "avc" },
  { codec: "avc1.4d0028", muxer: "avc" },
  { codec: "avc1.42001f", muxer: "avc" },
  { codec: "vp09.00.10.08", muxer: "vp9" },
] as const;

const even = (value: number) => Math.max(2, Math.round(value / 2) * 2);
/** One frame at 30 fps, in microseconds: the duration of a chunk whose encoder did not report one. */
const FRAME = Math.round(1_000_000 / 30);
/** How much shorter than planned a recording may come out (end-of-file rounding) before it is refused. */
const SHORT_TOLERANCE_SECONDS = 1;

export type Compressed = { video: Blob; poster: Blob; width: number; height: number; seconds: number; codec: string };

export async function compressVideo(file: Blob, preset: VideoPreset, startSeconds = 0, onProgress: (share: number) => void = () => {}): Promise<Compressed> {
  if (typeof VideoEncoder === "undefined" || typeof VideoFrame === "undefined") throw new Error("This browser cannot compress video. Use a current Chrome or Edge on a laptop.");
  const settings = VIDEO_PRESETS[preset];
  const url = URL.createObjectURL(file);
  const video = document.createElement("video");
  let finished = false;
  // Frames are read while the hidden player plays in real time, and a browser stops handing them over in a background
  // tab while playback runs on. So playback pauses with the tab and resumes when it is in front again.
  const onVisibility = () => {
    if (finished) return;
    if (document.hidden) video.pause();
    else void video.play().catch(() => {});
  };
  video.muted = true; video.playsInline = true; video.preload = "auto"; video.src = url;
  try {
    await new Promise<void>((resolve, reject) => { video.onloadedmetadata = () => resolve(); video.onerror = () => reject(new Error("This browser cannot play that video file. Try an MP4 or MOV from your phone.")); });
    const scale = Math.min(1, settings.maxHeight / video.videoHeight);
    const width = even(video.videoWidth * scale), height = even(video.videoHeight * scale);
    const start = Math.min(Math.max(0, startSeconds), Math.max(0, video.duration - 0.5));
    const seconds = Math.min(settings.maxSeconds, video.duration - start);
    let chosen: (typeof CODECS)[number] | null = null;
    for (const candidate of CODECS) {
      const support = await VideoEncoder.isConfigSupported({ codec: candidate.codec, width, height, bitrate: settings.bitrate, framerate: 30 }).catch(() => null);
      if (support?.supported) { chosen = candidate; break; }
    }
    if (!chosen) throw new Error("This browser cannot encode H.264 or VP9 video. Use a current Chrome or Edge on a laptop.");
    const muxer = new Muxer({ target: new ArrayBufferTarget(), video: { codec: chosen.muxer, width, height }, fastStart: "in-memory", firstTimestampBehavior: "offset" });
    let failure: Error | null = null;
    const fail = (error: unknown) => { failure ??= error instanceof Error ? error : new Error(String(error)); };
    const encoder = new VideoEncoder({
      output: (chunk, meta) => {
        try {
          // Some browsers leave `duration` empty on encoded chunks; the MP4 writer needs one, so pass it explicitly.
          const data = new Uint8Array(chunk.byteLength);
          chunk.copyTo(data);
          muxer.addVideoChunkRaw(data, chunk.type, chunk.timestamp, chunk.duration && chunk.duration > 0 ? chunk.duration : FRAME, meta);
        } catch (error) { fail(error); }
      },
      error: fail,
    });
    encoder.configure({ codec: chosen.codec, width, height, bitrate: settings.bitrate, framerate: 30, ...(chosen.muxer === "avc" ? { avc: { format: "avc" as const } } : {}) });
    const canvas = document.createElement("canvas");
    canvas.width = width; canvas.height = height;
    const context = canvas.getContext("2d")!;
    let poster: Blob | null = null;
    let frames = 0;
    video.currentTime = start;
    await new Promise<void>((resolve) => { video.onseeked = () => resolve(); });
    let lastTimestamp = -1;
    document.addEventListener("visibilitychange", onVisibility);
    await new Promise<void>((resolve, reject) => {
      const onFrame = (_now: number, info: { mediaTime: number }) => {
        if (failure) { reject(failure); return; }
        const elapsed = info.mediaTime - start;
        if (elapsed > seconds || video.ended) { finished = true; video.pause(); resolve(); return; }
        context.drawImage(video, 0, 0, width, height);
        const timestamp = Math.max(0, Math.round(elapsed * 1_000_000));
        if (timestamp > lastTimestamp) {
          const frame = new VideoFrame(canvas, { timestamp, duration: FRAME });
          encoder.encode(frame, { keyFrame: frames % 60 === 0 });
          frame.close();
          lastTimestamp = timestamp;
          frames += 1;
        }
        if (!poster) canvas.toBlob((blob) => { poster = blob; }, "image/webp", 0.82);
        onProgress(Math.min(1, elapsed / seconds));
        video.requestVideoFrameCallback(onFrame);
      };
      video.onended = () => { finished = true; resolve(); };
      video.requestVideoFrameCallback(onFrame);
      if (document.hidden) video.pause(); else video.play().catch(reject);
    });
    await encoder.flush();
    encoder.close();
    if (failure) throw failure;
    if (frames === 0) throw new Error("No frames could be read from that video.");
    // The real length is what was recorded, not what was planned; a recording that came out short is refused.
    const recorded = (lastTimestamp + FRAME) / 1_000_000;
    if (recorded < seconds - SHORT_TOLERANCE_SECONDS) {
      throw new Error(`Only ${recorded.toFixed(1)} s of ${seconds.toFixed(1)} s were recorded. Keep this tab in front while the video compresses, then upload it again.`);
    }
    muxer.finalize();
    for (let tries = 0; !poster && tries < 20; tries += 1) await new Promise((resolve) => setTimeout(resolve, 25));
    if (!poster) throw new Error("This browser cannot save WebP images. Use Chrome, Edge or Firefox.");
    onProgress(1);
    return { video: new Blob([muxer.target.buffer], { type: "video/mp4" }), poster, width, height, seconds: Math.round(Math.min(recorded, seconds) * 10) / 10, codec: chosen.codec };
  } finally {
    finished = true;
    document.removeEventListener("visibilitychange", onVisibility);
    video.removeAttribute("src");
    video.load();
    URL.revokeObjectURL(url);
  }
}

const sha256 = async (blob: Blob) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", await blob.arrayBuffer()))].map((byte) => byte.toString(16).padStart(2, "0")).join("");

/** Uploads one file straight to R2 with a URL the API signs; returns its public address. */
export async function uploadToStorage(kind: "video" | "poster", blob: Blob): Promise<string> {
  const signed = await api<{ uploadUrl: string; headers: Record<string, string>; publicUrl: string }>("POST", "/admin/media/uploads", { kind, size: blob.size, sha256: await sha256(blob) });
  const response = await fetch(signed.uploadUrl, { method: "PUT", body: blob, headers: signed.headers }).catch(() => null);
  if (!response?.ok) throw new Error(`The upload to video storage failed${response ? ` (${response.status})` : ""}. Check the bucket's CORS settings (docs/redesign/MEDIA.md §5).`);
  return signed.publicUrl;
}
