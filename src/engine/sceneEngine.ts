import { useEffect } from "react";

// The shared scroll-scene engine (src/useParallaxEngine.ts) loads on demand (makeoverTaskList.md M1.10): the page renders
// its static layout first, and the engine chunk is requested as soon as the app mounts, so the first screen does not
// wait for scene code and the initial script stays within its budget.
export function useScrollSceneEngine() {
  useEffect(() => {
    let stop: (() => void) | undefined;
    let cancelled = false;
    void import("../useParallaxEngine.ts").then(({ startScrollSceneEngine }) => {
      if (!cancelled) stop = startScrollSceneEngine();
    });
    return () => {
      cancelled = true;
      stop?.();
    };
  }, []);
}
