// Keyframes for scroll layers (`data-x`, `data-y`, … on a `[data-scroll-layer]`). Two forms:
//   "a,b,c"                   enter, middle, exit: stops at 0, .5 and 1 (one value v means -v,0,v; two mean a,b,b)
//   "0:40, .2:0, .6:0, 1:-60" any number of progress:value stops (progress 0–1, sorted, held flat outside them)
// Between two stops the value eases with smoothstep, so the three-value form samples exactly as it always has.
// `rest` is the value at the middle of the scene: the engine scales distance from it on smaller screens.

export type Keyframes = { readonly stops: ReadonlyArray<readonly [number, number]>; readonly rest: number };

const smoothstep = (value: number) => value * value * (3 - 2 * value);
const clamp = (value: number) => Math.min(1, Math.max(0, value));

function sampleStops(stops: Keyframes["stops"], progress: number): number {
  const first = stops[0]!;
  const last = stops[stops.length - 1]!;
  if (progress <= first[0]) return first[1];
  if (progress >= last[0]) return last[1];
  for (let index = 1; index < stops.length; index++) {
    const [at, value] = stops[index]!;
    if (progress <= at) {
      const [fromAt, fromValue] = stops[index - 1]!;
      const span = at - fromAt;
      return span <= 0 ? value : fromValue + (value - fromValue) * smoothstep((progress - fromAt) / span);
    }
  }
  return last[1];
}

export function parseKeyframes(value: string | undefined, fallback: number): Keyframes {
  const parts = value?.split(",").map((part) => part.trim()).filter(Boolean) ?? [];
  if (parts.some((part) => part.includes(":"))) {
    const stops = parts
      .map((part) => part.split(":").map(Number) as [number, number])
      .filter(([at, stopValue]) => Number.isFinite(at) && Number.isFinite(stopValue))
      .map(([at, stopValue]) => [clamp(at), stopValue] as const)
      .sort((a, b) => a[0] - b[0]);
    if (stops.length) return { stops, rest: sampleStops(stops, 0.5) };
    return { stops: [[0, fallback]], rest: fallback };
  }
  const values = parts.map(Number).filter(Number.isFinite);
  const [a, b, c] = values.length === 1 ? [-values[0]!, 0, values[0]!]
    : values.length === 2 ? [values[0]!, values[1]!, values[1]!]
    : values.length >= 3 ? [values[0]!, values[1]!, values[2]!]
    : [fallback, fallback, fallback];
  return { stops: [[0, a], [0.5, b], [1, c]], rest: b };
}

export function sampleKeyframes(frames: Keyframes, progress: number): number {
  return sampleStops(frames.stops, clamp(progress));
}
