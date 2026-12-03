import { useEffect, useRef, type ComponentProps } from "react";
import { createPortal } from "react-dom";
import { z } from "zod";
import { defineComponent, type BlockProps } from "../registry/types.ts";
import { presence, text } from "../registry/props.ts";

// The shared detail overlay (one portal per overlay node). Open while its subject exists; Close and Escape report
// `onClose`, whose actions decide what closing means (leave the route, clear the modal). Locks body scroll and
// restores the previously focused element on close.

const focusDelay = 350;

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
  const onClose = useRef(() => actions.emit("onClose"));
  onClose.current = () => actions.emit("onClose");
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement;
    document.body.classList.add("overlay-open");
    const focusTimer = setTimeout(() => closeRef.current?.focus({ preventScroll: true }), focusDelay);
    const key = (event: KeyboardEvent) => event.key === "Escape" && onClose.current();
    addEventListener("keydown", key);
    return () => {
      document.body.classList.remove("overlay-open");
      clearTimeout(focusTimer);
      removeEventListener("keydown", key);
      previous?.focus({ preventScroll: true });
    };
  }, [open]);
  return createPortal(
    <div className={`overlay ${open ? "open" : ""}`} role="dialog" aria-modal="true" aria-label={label} aria-hidden={!open}>
      <div className="overlay-bar"><span>{label}</span><MagneticButton ref={closeRef} className="close" onClick={() => onClose.current()} aria-label={labels.closeAria}>{`${labels.close} `}<span>×</span></MagneticButton></div>
      <div className="overlay-scroll">{open ? children : null}</div>
    </div>,
    document.body,
  );
}

export const detailOverlay = defineComponent({ props, component: DetailOverlay, triggers: ["onClose"], children: true });
