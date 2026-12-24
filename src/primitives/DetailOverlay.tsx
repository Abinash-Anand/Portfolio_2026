import { useEffect, useRef, type ComponentProps } from "react";
import { createPortal } from "react-dom";
import { z } from "zod";
import { defineComponent, type BlockProps } from "../registry/types.ts";
import { presence, text } from "../registry/props.ts";

// The shared detail overlay (one portal per overlay node). Open while its subject exists; Close and Escape report
// `onClose`, whose actions decide what closing means (leave the route, clear the modal). Locks body scroll and
// restores the previously focused element on close. While open, Tab and Shift+Tab stay inside the dialog, and its
// scroll area is focusable so the keyboard can scroll text-only content.

const focusDelay = 350;
const focusable = "a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex=\"-1\"])";

export function MagneticButton({ children, className = "", ...props }: ComponentProps<"button">) {
  return <span className="magnetic-anchor"><button className={`magnetic ${className}`} {...props}>{children}</button></span>;
}

const props = z.object({
  open: presence,
  label: text,
  labels: z.object({ close: text, closeAria: text }),
});

function DetailOverlay({ open, label, labels, actions, children }: BlockProps<z.infer<typeof props>>) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const onClose = useRef(() => actions.emit("onClose"));
  onClose.current = () => actions.emit("onClose");
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement;
    document.body.classList.add("overlay-open");
    // Initial focus goes to Close once the overlay has opened, unless the visitor already acted inside it (e.g. pressed
    // play on a walkthrough in the first half second); then their focus stays where it is.
    // A busy page (a WebGL scene behind the overlay) can hold the overlay's visibility transition at its start, where a
    // focus() call is silently ignored; try again briefly until Close takes the focus.
    let tries = 0;
    const focusClose = () => {
      const panel = closeRef.current?.closest(".overlay");
      if (panel && document.activeElement && document.activeElement !== document.body && panel.contains(document.activeElement)) return;
      closeRef.current?.focus({ preventScroll: true });
      if (document.activeElement !== closeRef.current && ++tries < 20) focusTimer = setTimeout(focusClose, focusDelay / 3);
    };
    let focusTimer = setTimeout(focusClose, focusDelay);
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") { onClose.current(); return; }
      if (event.key !== "Tab" || !dialogRef.current) return;
      const items = [...dialogRef.current.querySelectorAll<HTMLElement>(focusable)].filter((item) => item.getClientRects().length > 0);
      if (!items.length) return;
      const [first, last] = [items[0]!, items[items.length - 1]!];
      const inside = dialogRef.current.contains(document.activeElement);
      if (!inside || (event.shiftKey && document.activeElement === first)) { event.preventDefault(); (event.shiftKey ? last : first).focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    addEventListener("keydown", key);
    return () => {
      document.body.classList.remove("overlay-open");
      clearTimeout(focusTimer);
      removeEventListener("keydown", key);
      previous?.focus({ preventScroll: true });
    };
  }, [open]);
  return createPortal(
    <div ref={dialogRef} className={`overlay ${open ? "open" : ""}`} role="dialog" aria-modal="true" aria-label={label} aria-hidden={!open}>
      <div className="overlay-bar"><span>{label}</span><MagneticButton ref={closeRef} className="close" onClick={() => onClose.current()} aria-label={labels.closeAria}>{`${labels.close} `}<span>×</span></MagneticButton></div>
      <div className="overlay-scroll" tabIndex={open ? 0 : -1}>{open ? children : null}</div>
    </div>,
    document.body,
  );
}

export const detailOverlay = defineComponent({ props, component: DetailOverlay, triggers: ["onClose"], children: true });
