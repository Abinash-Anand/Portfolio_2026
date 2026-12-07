// The length check for compressed videos (admin/forms/video.ts), kept free of browser imports so it can be tested.

/** How much shorter than planned a recording may come out (end-of-file rounding) before it is refused. */
const SHORT_TOLERANCE_SECONDS = 1;

/** The recorded length, or an error when it came out more than a second shorter than planned (a background tab). */
export function checkRecordedLength(recorded: number, planned: number): number {
  if (recorded < planned - SHORT_TOLERANCE_SECONDS) {
    throw new Error(`Only ${recorded.toFixed(1)} s of ${planned.toFixed(1)} s were recorded. Keep this tab in front while the video compresses, then upload it again.`);
  }
  return recorded;
}
