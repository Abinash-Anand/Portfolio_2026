import { z } from "zod";
import { defineComponent } from "../registry/types.ts";

function ScrollProgress() {
  return <div className="scroll-progress" aria-hidden="true" />;
}

export const scrollProgress = defineComponent({ props: z.object({}), component: ScrollProgress });
