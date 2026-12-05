// A dashboard tab opened before a deploy still asks for the previous build's code chunks, which the host no longer
// serves (the owner saw "Failed to fetch dynamically imported module" when uploading a video). Turn that into a plain
// instruction to reload instead of a raw browser error.

export const STALE_DASHBOARD = "The dashboard was updated after you opened this page. Save your draft (or copy unsaved text), then reload to continue.";

export class StaleDashboard extends Error {
  constructor() { super(STALE_DASHBOARD); }
}

const chunkFailure = /dynamically imported module|importing a module script failed|error loading dynamically imported module|failed to load module script/i;

/** Loads a lazily imported module; a chunk that no longer exists becomes `StaleDashboard`. */
export async function loadModule<T>(loader: () => Promise<T>): Promise<T> {
  try {
    return await loader();
  } catch (error) {
    if (error instanceof Error && chunkFailure.test(error.message)) throw new StaleDashboard();
    throw error;
  }
}
