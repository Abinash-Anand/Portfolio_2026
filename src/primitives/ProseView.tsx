import { Fragment } from "react";
import type { ProseProps } from "./Prose.tsx";

// The view of the `prose` block (see Prose.tsx), loaded on demand: only the Impressum and privacy pages use it.
export default function Prose({ sections }: ProseProps) {
  return (
    <div className="prose">
      {sections.map((section, index) => (
        <section key={index} className="prose-section">
          {section.heading && <h2>{section.heading}</h2>}
          {section.body.split(/\n\s*\n/).filter((paragraph) => paragraph.trim()).map((paragraph, at) => (
            <p key={at}>{paragraph.trim().split("\n").map((line, row) => <Fragment key={row}>{row > 0 && <br />}{line}</Fragment>)}</p>
          ))}
        </section>
      ))}
    </div>
  );
}
