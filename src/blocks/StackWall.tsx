import { z } from "zod";
import type { Portfolio } from "../app/domain/portfolioData.ts";
import { defineComponent, type BlockProps } from "../registry/types.ts";
import { entities, text } from "../registry/props.ts";

const props = z.strictObject({
  groups: entities<Portfolio["technologies"][number]>(),
  depthLabels: z.strictObject({ daily: text, shipped: text, familiar: text }),
});

const depths = ["daily", "shipped", "familiar"] as const;

function StackWall({ groups, depthLabels }: BlockProps<z.infer<typeof props>>) {
  const items = groups.flatMap((group) => group.items);
  return (
    <div className="stack-depths">
      {depths.map((depth) => (
        <section className="stack-tier" key={depth} aria-labelledby={`stack-tier-${depth}`}>
          <h3 id={`stack-tier-${depth}`}>{depthLabels[depth]}</h3>
          <ul className="stack-tier-list">
            {items.filter((item) => item.depth === depth).map((item, index) => (
              <li key={`${depth}-${index}`}>
                <b>{item.name}</b>
                {item.usedIn && <span>{item.usedIn}</span>}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

export const stackWall = defineComponent({ props, component: StackWall });
