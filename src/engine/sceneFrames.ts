// Per-frame drawing inside the shared scene engine (2026-12-24, curved work strip). A block that paints its own pixels
// (WebGL) registers one draw function for its pinned scene; the engine calls it from its single requestAnimationFrame
// loop with the scene's progress, so there is never a second animation loop. A draw returns true while it is still
// settling, which keeps the engine rendering; `requestSceneFrame` wakes the engine for input that is not a scroll
// (hover, a resize, a texture that finished loading).

export type SceneFrame = (progress: number, elapsed: number) => boolean;

const frames = new Map<Element, SceneFrame>();
let wake: (() => void) | null = null;

export function registerSceneFrame(scene: Element, draw: SceneFrame): () => void {
  frames.set(scene, draw);
  wake?.();
  return () => { if (frames.get(scene) === draw) frames.delete(scene); };
}

export function requestSceneFrame() {
  wake?.();
}

/** The engine's side: the draw function of a scene element, if any. */
export const sceneFrameOf = (scene: Element) => frames.get(scene);

/** The engine connects its render request on start and clears it when it stops. */
export function connectSceneFrames(request: (() => void) | null) {
  wake = request;
}

/** Whether the engine is running (a block draws a still frame itself until it is). */
export const sceneFramesConnected = () => wake !== null;
