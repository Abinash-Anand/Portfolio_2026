import { useCallback, useState, type FocusEvent, type PointerEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";

// Floating preview (redesign SPEC §2.2): a card that follows a fine pointer over list rows (the shared scene engine
// eases it, see useParallaxEngine "preview"), or sits beside a row focused from the keyboard. It is decorative
// (`aria-hidden`): everything in it is also in the row or the case study. Touch never opens it; the row opens directly.

type Anchor = "pointer" | "focus";
type Open = { readonly key: string; readonly anchor: Anchor; readonly x: number; readonly y: number };

const GAP = 24;
const EDGE = 8;

export function useFloatingPreview() {
  const [open, setOpen] = useState<Open | null>(null);
  const handlers = useCallback((key: string) => ({
    onPointerEnter: (event: PointerEvent<HTMLElement>) => {
      if (event.pointerType !== "mouse" && event.pointerType !== "pen") return;
      setOpen({ key, anchor: "pointer", x: event.clientX + GAP, y: event.clientY + GAP });
    },
    onPointerLeave: () => setOpen((current) => (current?.key === key && current.anchor === "pointer" ? null : current)),
    onFocus: (event: FocusEvent<HTMLElement>) => {
      if (!(event.target as HTMLElement).matches(":focus-visible")) return;
      const rect = event.currentTarget.getBoundingClientRect();
      // Document coordinates, so the card stays beside the row while focus scrolls it into view.
      setOpen({ key, anchor: "focus", x: rect.right + scrollX, y: rect.top + scrollY + EDGE });
    },
    onBlur: () => setOpen((current) => (current?.key === key && current.anchor === "focus" ? null : current)),
  }), []);
  return { openKey: open?.key ?? null, open, handlers };
}

export function FloatingPreview({ open, children }: { open: Open | null; children: ReactNode }) {
  if (!open || typeof document === "undefined") return null;
  // Keyboard placement: right-aligned to the row; pointer placement: the engine takes over after this first frame.
  const style = open.anchor === "focus"
    ? { "--preview-x": `calc(${open.x}px - var(--space-preview-width))`, "--preview-y": `${open.y}px` }
    : { "--preview-x": `${open.x}px`, "--preview-y": `${open.y}px` };
  return createPortal(
    <div className="preview-card" data-state="open" data-anchor={open.anchor} aria-hidden="true" style={style as React.CSSProperties}>{children}</div>,
    document.body,
  );
}
