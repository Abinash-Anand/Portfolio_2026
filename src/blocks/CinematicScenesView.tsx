import type { CSSProperties, MouseEvent } from "react";
import { useMotion } from "../engine/motion.ts";
import { rememberSharedTitle } from "../engine/sharedTitle.ts";
import { TechnicalVisual } from "./TechnicalVisual.tsx";
import { Media } from "./Media.tsx";
import type { AboutWipeProps, CaseZoomProps, StackFlythroughProps } from "./CinematicScenes.tsx";

// Views of the cinematic scenes (CinematicScenes.tsx). Every move is CSS driven by the pinned scene's own
// --scene-progress, written by the shared scene engine (src/index.css, "Cinematic scenes"); nothing here runs a loop.
// Where the pins are not live (phones, short screens, reduced motion) each scene is a plain, still section.

const plainClick = (event: MouseEvent) => event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

/** Zoom-through, 280 svh. 0–50 %: the frame opens from a card to the full screen; the drawing settles from 1.4× and
 * drifts; the heading leaves upward. 42–75 %: the outcome rises; 55–90 %: the facts slide in one after another. */
export function CaseZoom({ project, heading, label, factLabels, labels, actions }: CaseZoomProps) {
  const m = useMotion();
  const { metadata } = project;
  const payload = { item: project, index: 0 };
  const href = actions.href("onItemOpen", payload);
  const open = (event: MouseEvent<HTMLAnchorElement>) => {
    if (plainClick(event)) rememberSharedTitle(event.currentTarget.querySelector(".case-zoom-title-text"));
    actions.link("onItemOpen", payload)(event);
  };
  const facts = [
    metadata.result && { label: metadata.result.label, value: metadata.result.value },
    metadata.stack?.length && { label: factLabels.stack, value: metadata.stack.slice(0, 2).join(" · ") },
    metadata.role && { label: factLabels.role, value: metadata.role },
  ].filter((fact): fact is { label: string; value: string } => Boolean(fact));
  return (
    <div className="case-zoom pinned-track" data-pin-phone="off" style={{ "--pin-length": "280svh" } as CSSProperties} {...m.scene("pinned")}>
      <div className="case-zoom-stage pinned-stage">
        <div className="case-zoom-head">
          <h3>{heading}</h3>
          <p>{label} · {metadata.title}</p>
        </div>
        <div className="case-zoom-frame">
          <div className="case-zoom-art" aria-hidden="true">
            {metadata.media ? <Media media={metadata.media} decorative className="case-zoom-media" /> : <TechnicalVisual visual={project.visual} large />}
          </div>
          <div className="case-zoom-over">
            <h3 className="case-zoom-title"><a href={href} onClick={open} data-cursor={labels.projectCursor}><span className="case-zoom-title-text">{metadata.outcome ?? metadata.title}</span></a></h3>
            <ul className="case-zoom-facts">
              {facts.map((fact, index) => <li key={fact.label} style={{ "--i": index } as CSSProperties}><span>{fact.label}</span><b>{fact.value}</b></li>)}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Fly-through, 320 svh. Every tool sits at its own depth (a seeded layout, the same on every render); the camera
 * travels 2400 px into the field, so tools grow, pass the viewer and fade. Core tools (used in two or more places)
 * are outlined in the accent. 72–100 %: the line lands as the field clears. */
export function StackFlythrough({ groups, label, title }: StackFlythroughProps) {
  const m = useMotion();
  const items = groups.flatMap((group) => group.items);
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const tiles = items.map((item, index) => {
    const z = -200 - (index / items.length) * 2600 - random() * 300;
    const angle = random() * Math.PI * 2;
    const radius = 18 + random() * 26;
    return { name: item.name, core: item.places.length >= 2, x: Math.cos(angle) * radius, y: Math.sin(angle) * radius * 0.62, z };
  });
  return (
    <div className="stack-fly pinned-track" data-pin-phone="off" style={{ "--pin-length": "320svh" } as CSSProperties} {...m.scene("pinned")}>
      <div className="stack-fly-stage pinned-stage">
        <p className="stack-fly-label">{label}</p>
        <ul className="stack-fly-camera">
          {tiles.map((tile) => (
            <li key={tile.name} className="stack-fly-tile" data-core={tile.core || undefined} style={{ "--x": `${tile.x.toFixed(1)}vw`, "--y": `${tile.y.toFixed(1)}vh`, "--z": tile.z.toFixed(0) } as CSSProperties}>{tile.name}</li>
          ))}
        </ul>
        <p className="stack-fly-line">{title}</p>
      </div>
    </div>
  );
}

/** Split wipe, 240 svh. 0–35 %: the portrait wipes open from the left and settles from 1.3× while a halftone drifts
 * across it; 18–70 %: the statement lights up word by word; 55–90 %: the figures rise at three speeds. */
export function AboutWipe({ label, person, statement, projects = [], productsLabel, note, itemsLabel, items }: AboutWipeProps) {
  const m = useMotion();
  const words = statement.trim().split(/\s+/);
  const featured = projects.filter((project) => project.metadata.featured);
  const stats = items ? [] : [
    ...featured.filter((project) => project.metadata.result).slice(0, 2).map((project) => ({ value: project.metadata.result!.value, label: `${project.metadata.result!.label} · ${project.metadata.title}` })),
    ...(productsLabel ? [{ value: String(featured.length), label: productsLabel }] : []),
  ];
  return (
    <div className="about-wipe pinned-track" data-pin-phone="off" style={{ "--pin-length": "240svh" } as CSSProperties} {...m.scene("pinned")}>
      <div className="about-wipe-stage pinned-stage">
        <div className="about-wipe-half">
          <img src={person.portrait} alt={person.name} />
          <span className="about-wipe-dots" aria-hidden="true" />
        </div>
        <div className="about-wipe-text">
          <p className="about-wipe-label">{label}</p>
          <p className="about-wipe-words" style={{ "--count": words.length } as CSSProperties}>
            {words.map((word, index) => <span key={`${word}${index}`} style={{ "--n": index } as CSSProperties}>{word} </span>)}
          </p>
          {/* The rise is staggered by --i (CSS: starts at 55 % + 5 % per step, 25 % long); steps stay under 2.5 so the
              last item lands by 92 % of the scene. */}
          {items ? (
            <div className="about-wipe-notes">
              {note && <p className="about-wipe-note" style={{ "--i": 0 } as CSSProperties}>{note}</p>}
              {itemsLabel && <p className="about-wipe-items-label" style={{ "--i": 0.5 } as CSSProperties}>{itemsLabel}</p>}
              <ul className="about-wipe-items">
                {items.map((item, index) => <li key={item} style={{ "--i": 1 + index * 0.4 } as CSSProperties}>{item}</li>)}
              </ul>
            </div>
          ) : (
            <ul className="about-wipe-stats">
              {stats.map((stat, index) => <li key={stat.label} style={{ "--i": index } as CSSProperties}><b>{stat.value}</b><span>{stat.label}</span></li>)}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
