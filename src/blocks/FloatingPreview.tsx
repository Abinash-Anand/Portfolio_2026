import { useCallback, useEffect, useState, type CSSProperties, type FocusEvent, type PointerEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { MediaRef } from "../app/domain/portfolioData.ts";
import { Media } from "./Media.tsx";

// The preview card (B00 card family, B10 note; makeoverTaskList.md M1.8): image or silent film on top, one line and a
// key fact. With a fine pointer it sits right of the cursor (flipping at the screen edge) and just below the row it
// previews, so it never covers the row text; the shared scene engine moves it with a 120 ms lag (useParallaxEngine
// "Preview card"). Keyboard focus shows it beside the row; Escape or blur hides it. Touch never opens it: the row
// opens directly. It is decorative (`aria-hidden`): everything in it is also in the row or on the page it opens.

type Anchor = "pointer" | "focus";
type Open = { readonly key: string; readonly anchor: Anchor; readonly x: number; readonly y: number };

const GAP = 24;
const EDGE = 8;
const SOURCE = "data-preview-source";

function markSource(element: Element | null) {
  document.querySelectorAll(`[${SOURCE}]`).forEach((node) => { if (node !== element) node.removeAttribute(SOURCE); });
  element?.setAttribute(SOURCE, "");
}

export function useFloatingPreview() {
  const [open, setOpen] = useState<Open | null>(null);
  useEffect(() => {
    if (!open) { markSource(null); return; }
    const close = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(null); };
    addEventListener("keydown", close);
    return () => removeEventListener("keydown", close);
  }, [open]);
  const handlers = useCallback((key: string) => ({
    onPointerEnter: (event: PointerEvent<HTMLElement>) => {
      if (event.pointerType !== "mouse" && event.pointerType !== "pen") return;
      markSource(event.currentTarget);
      setOpen({ key, anchor: "pointer", x: event.clientX + GAP, y: event.clientY + GAP });
    },
    onPointerLeave: () => setOpen((current) => (current?.key === key && current.anchor === "pointer" ? null : current)),
    onFocus: (event: FocusEvent<HTMLElement>) => {
      if (!(event.target as HTMLElement).matches(":focus-visible")) return;
      markSource(event.currentTarget);
      const rect = event.currentTarget.getBoundingClientRect();
      // Document coordinates, so the card stays beside the row while focus scrolls it into view.
      setOpen({ key, anchor: "focus", x: rect.right + scrollX, y: rect.bottom + scrollY + EDGE });
    },
    onBlur: () => setOpen((current) => (current?.key === key && current.anchor === "focus" ? null : current)),
  }), []);
  return { openKey: open?.key ?? null, open, handlers };
}

export function FloatingPreview({ open, children }: { open: Open | null; children: ReactNode }) {
  if (!open || typeof document === "undefined") return null;
  // Keyboard placement: right-aligned under the row; pointer placement: the engine takes over after this first frame.
  const style = open.anchor === "focus"
    ? { "--preview-x": `max(var(--space-8), calc(${open.x}px - var(--space-preview-card)))`, "--preview-y": `${open.y}px` }
    : { "--preview-x": `${open.x}px`, "--preview-y": `${open.y}px` };
  return createPortal(
    <div className="preview-card" data-state="open" data-anchor={open.anchor} aria-hidden="true" style={style as CSSProperties}>{children}</div>,
    document.body,
  );
}

/** The card's content: media on top, one line, the key fact. Any part may be missing. */
export function PreviewBody({ media, line, fact, children }: { media?: MediaRef; line?: string; fact?: string; children?: ReactNode }) {
  return (
    <>
      {media && <Media media={media} eager decorative className="preview-media" />}
      <div className="preview-text">
        {line && <p className="preview-line">{line}</p>}
        {fact && <p className="preview-fact">{fact}</p>}
        {children}
      </div>
    </>
  );
}
