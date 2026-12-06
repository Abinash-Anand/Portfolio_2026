import type { ReactNode } from "react";
import { useMotion } from "../engine/motion.ts";

// Browser frame (B00 card family; makeoverTaskList.md M1.9): a light bar with three dots above an image or film, 14 px
// corners and the deep card shadow. With `depth`, the frame (not the media inside it) is the scroll layer: it travels
// 1.15× the text and settles from scale 1.06 to 1, so the media keeps one owner for its own transform.

export function Frame({ children, depth = false, travel = 40, label, className }: { children: ReactNode; depth?: boolean; travel?: number; label?: string; className?: string }) {
  const m = useMotion();
  const move = Math.round(travel * 1.15);
  const layer = depth ? m.layer({ y: `${move},0,${-move}`, scale: "1.06,1,1", damping: "0.16", phone: "0.6" }) : {};
  return (
    <figure className={["frame", depth ? "scroll-layer" : "", className].filter(Boolean).join(" ")} {...layer}>
      <span className="frame-bar" aria-hidden="true"><i /><i /><i />{label && <span className="frame-label">{label}</span>}</span>
      <span className="frame-media">{children}</span>
    </figure>
  );
}
