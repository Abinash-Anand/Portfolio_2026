import { useEffect, useRef } from "react";
import { z } from "zod";
import { defineComponent } from "../registry/types.ts";

// Contextual cursor: follows fine pointers and shows the `data-cursor` label of the element under it.
function Cursor() {
  const cursor = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = cursor.current;
    if (!node || !matchMedia("(pointer: fine)").matches) return;
    const over = (event: MouseEvent) => {
      const target = (event.target as HTMLElement).closest<HTMLElement>("[data-cursor]");
      const label = target?.dataset.cursor || "";
      if (node.textContent !== label) {
        node.dataset.state = target ? "active" : "";
        node.textContent = label;
      }
    };
    document.addEventListener("mouseover", over);
    return () => {
      document.removeEventListener("mouseover", over);
    };
  }, []);
  return <div ref={cursor} className="cursor" aria-hidden="true" />;
}

export const cursor = defineComponent({ props: z.object({}), component: Cursor });
