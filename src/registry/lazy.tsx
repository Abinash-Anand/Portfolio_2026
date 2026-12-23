import { lazy, Suspense, type ComponentType } from "react";

// A block whose view loads on demand (makeoverTaskList.md M1.10): its props schema stays in the main bundle, so the
// page is validated before it renders, while the view code is a separate chunk. The chunk is requested as soon as the
// block module is evaluated, so it is usually there by the time the page renders, and it never blocks the first script.
const loading = new Set<Promise<unknown>>();

/** Resolves once every on-demand view requested so far has loaded (or failed). */
export function viewsLoaded(): Promise<void> {
  return Promise.allSettled([...loading]).then(() => undefined);
}

/** Resolves once every on-demand view requested so far has loaded and rendered (no placeholder left), within 3 s. */
export function viewsRendered(): Promise<void> {
  return viewsLoaded().then(() => new Promise<void>((done) => {
    const started = performance.now();
    const check = () => {
      if (!document.querySelector(".lazy-view-placeholder") || performance.now() - started > 3000) done();
      else requestAnimationFrame(check);
    };
    check();
  }));
}

export function lazyView<P extends object>(load: () => Promise<{ default: ComponentType<P> }>): ComponentType<P> {
  const pending = load();
  loading.add(pending);
  const View = lazy(() => pending);
  return function LazyBlock(props: P) {
    // Until the view arrives, hold a screen of space so the content after it starts below the fold and does not
    // jump into view (no layout shift, M4.3).
    return <Suspense fallback={<div className="lazy-view-placeholder" aria-hidden="true" />}><View {...props} /></Suspense>;
  };
}
