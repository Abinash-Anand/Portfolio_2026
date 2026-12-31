import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent } from "react";
import { createPortal } from "react-dom";
import type { Experience } from "../app/domain/portfolioData.ts";
import type { PortfolioProjectView } from "../app/application/portfolioProjects.ts";
import { useMotion } from "../engine/motion.ts";
import { canDrawFold } from "./foldDrum.ts";
import { paintCapabilityCard, paintEvidenceThumb, readFoldTheme, toneIsLight, type EvidencePicture, type FoldTone, type ProofSpot } from "./foldCards.ts";
import { useFoldScene } from "./foldScene.ts";
import { loadImage, posterSource } from "./curvePosters.ts";
import type { CapabilityFoldProps } from "./CapabilityFold.tsx";

// How I engineer (owner choice, 2026-12-24; designTaskList.md DS2): the Experience fold carousel (src/blocks/foldDrum.ts)
// on the paper ground, one card per capability, painted from content. Real links lie over the proof tiles of the card
// in focus (switched off while the cards move), with a full-card button under them and a "Read more" chip; either
// opens the detail sheet, which unfolds from its top edge: the capability's story, each proof with what was done there
// and its link, and every tool with where it was used. A proof tile opens the sheet at that proof. Reduced motion,
// short screens and browsers without usable WebGL get every capability as a plain open list. No letter scramble here.

type Proof =
  | { kind: "project"; project: PortfolioProjectView; index: number; line: string; kicker: string; title: string; image?: string }
  | { kind: "role"; entry: Experience; index: number; line: string; kicker: string; title: string; image?: string }
  | { kind: "site"; line: string; kicker: string; title: string; image?: string };
type Cap = { id: string; title: string; how: string; story: readonly string[]; proofs: Proof[]; tools: { name: string; used: string }[]; tone: FoldTone };

const pad2 = (value: number) => String(value).padStart(2, "0");
/** "Dec 2024—Apr 2025" → "2024–25"; "Jun—Aug 2026" → "2026". */
function yearsOf(period: string) {
  const years = [...new Set(period.match(/\d{4}/g) ?? [])];
  return years.length > 1 ? `${years[0]}–${years[years.length - 1]!.slice(2)}` : (years[0] ?? period);
}
const figureOf = (text: string) => /\d[\d.,]*\s?%|\d[\d.,]*\+/.exec(text)?.[0].replace(/\s/g, "") ?? "";

function useCapabilities({ services, projects, experience, technologies, tones, labels, site }: CapabilityFoldProps): Cap[] {
  return useMemo(() => {
    const projectIndex = new Map(projects.map((project, index) => [project.metadata.slug, { project, index }]));
    const roleIndex = new Map(experience.map((entry, index) => [entry.id, { entry, index }]));
    const used = new Map(technologies.flatMap((group) => group.items.map((item) => [item.name, item.usedIn] as const)));
    return services.filter((service) => service.evidence).map((service, index) => {
      const evidence = service.evidence!;
      const proofs = evidence.proofs.flatMap((proof): Proof[] => {
        const project = projectIndex.get(proof.ref);
        if (project) {
          const year = project.project.metadata.year;
          return [{ kind: "project", ...project, line: proof.line, kicker: [labels.project, year].filter(Boolean).join(" · "), title: project.project.metadata.title, image: proof.image }];
        }
        const role = roleIndex.get(proof.ref);
        if (role) return [{ kind: "role", ...role, line: proof.line, kicker: `${labels.role} · ${yearsOf(role.entry.period)}`, title: role.entry.company, image: proof.image }];
        if (proof.ref === "site" && site) return [{ kind: "site", line: proof.line, kicker: site.kicker, title: site.title, image: proof.image }];
        return []; // a hidden or deleted project, or an unknown place: left out, never an error
      });
      return {
        id: service.id, title: service.title, how: evidence.how, story: service.story?.paragraphs ?? [service.description], proofs,
        tools: evidence.tools.map((name) => ({ name, used: used.get(name) ?? "" })), tone: tones[index % tones.length]!,
      };
    });
  }, [services, projects, experience, technologies, tones, labels, site]);
}

/** A proof tile's picture: an image when there is one, else the project's drawing, the role's figure, the site grid. */
function pictureSource(proof: Proof): string {
  if (proof.image) return proof.image;
  return proof.kind === "project" ? posterSource(proof.project) : "";
}
async function pictureOf(proof: Proof): Promise<EvidencePicture> {
  const src = pictureSource(proof);
  if (src) return { kind: "image", image: await loadImage(src) };
  if (proof.kind === "project") return { kind: "visual", visual: proof.project.visual };
  if (proof.kind === "role") return { kind: "metric", figure: figureOf(proof.line) || figureOf(proof.entry.highlights?.[0] ?? "") };
  return { kind: "grid" };
}

export default function CapabilityFold(props: CapabilityFoldProps) {
  const caps = useCapabilities(props);
  const [webgl, setWebgl] = useState(canDrawFold);
  const fail = useCallback(() => setWebgl(false), []);
  const [sheet, setSheet] = useState<{ index: number; hit: number; from: HTMLElement | null } | null>(null);
  const open = useCallback((index: number, hit = -1, from: HTMLElement | null = null) => setSheet({ index, hit, from: from ?? (document.activeElement as HTMLElement | null) }), []);
  if (!caps.length) return null;
  return (
    <div className="capability-fold-block" data-mode={webgl ? "drum" : "flat"}>
      {webgl && <Drum {...props} caps={caps} onFail={fail} onOpen={open} />}
      <Flat {...props} caps={caps} />
      {sheet && <Sheet {...props} caps={caps} sheet={sheet} onClosed={() => setSheet(null)} />}
    </div>
  );
}

function Drum(props: CapabilityFoldProps & { caps: Cap[]; onFail: () => void; onOpen: (index: number, hit?: number, from?: HTMLElement | null) => void }) {
  const { caps, labels, onFail, onOpen } = props;
  const m = useMotion();
  const track = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [current, setCurrent] = useState(0);
  const [spots, setSpots] = useState<ProofSpot[][]>([]);
  const count = caps.length;
  const signature = JSON.stringify(caps.map((cap) => [cap.title, cap.how, cap.tone, cap.proofs.map((proof) => [proof.kicker, proof.title, proof.line, pictureSource(proof)]), cap.tools]));
  const restCanvas = useRef<HTMLCanvasElement | null>(null);
  const control = useFoldScene({
    rest: restCanvas,
    track, canvas, count, signature,
    shape: { tall: 0.6, tallPhone: 0.6, aspect: 0.5 },
    drum: { shade: 0.3, crease: 0.2 },
    paint: async (layout, ratio) => {
      const element = track.current;
      if (!element) return null;
      const theme = readFoldTheme(element);
      const pictures = await Promise.all(caps.map((cap) => Promise.all(cap.proofs.map(pictureOf))));
      const painted = caps.map((cap, index) => paintCapabilityCard({
        number: `${pad2(index + 1)} / ${pad2(count)}`, title: cap.title, how: cap.how, tone: cap.tone, tools: cap.tools,
        proofs: cap.proofs.map((proof, j) => ({ kicker: proof.kicker, title: proof.title, line: proof.line, picture: pictures[index]![j]! })),
      }, labels, layout.width * ratio, layout.height * ratio, ratio, theme));
      setSpots(painted.map((card) => card.spots));
      return painted.map((card) => card.canvas);
    },
    onCurrent: setCurrent,
    onLayout: (layout) => {
      const element = track.current;
      if (!element) return;
      element.style.setProperty("--fold-card-w", `${layout.width}px`);
      element.style.setProperty("--fold-card-h", `${layout.height}px`);
      element.style.setProperty("--fold-card-y", `${layout.offsetY}px`);
    },
    onFail,
  });
  const go = (index: number) => control.current?.go(index);
  const cap = caps[current] ?? caps[0]!;
  return (
    <div ref={track} className="capability-fold fold-track pinned-track" style={{ "--pin-length": `${100 + Math.max(1, count - 1) * 85}svh`, "--pin-length-phone": `${100 + Math.max(1, count - 1) * 85}svh` } as CSSProperties} {...m.scene("pinned")}
      onKeyDown={(event) => {
        if (event.key === "ArrowDown") { event.preventDefault(); go(current + 1); }
        if (event.key === "ArrowUp") { event.preventDefault(); go(current - 1); }
      }}>
      <div className="capability-fold-stage fold-stage pinned-stage" tabIndex={-1}>
        <canvas ref={canvas} className="fold-canvas" aria-hidden="true" />
        <canvas ref={restCanvas} className="fold-rest-card" aria-hidden="true" />
        <div className="fold-frame capability-fold-frame" data-light={toneIsLight(cap.tone) ? "" : undefined}>
          <i /><i /><i /><i />
          <button type="button" className="capability-fold-open" aria-label={`${labels.readMoreAbout} ${cap.title}`} onClick={(event) => onOpen(current, -1, event.currentTarget)} />
          <span className="capability-fold-more" aria-hidden="true">{labels.readMore} <i>↗</i></span>
          <div className="capability-fold-spots">
            {(spots[current] ?? []).map((spot, k) => {
              const proof = cap.proofs[k];
              if (!proof) return null;
              return (
                <a key={`${cap.id}-${k}`} className="capability-fold-spot" href={`#${cap.id}`} style={{ left: spot.x + 8, top: spot.y + 8, width: spot.width, height: spot.height }} aria-label={`${proof.title}: ${proof.line}`}
                  onClick={(event) => { event.preventDefault(); onOpen(current, k, event.currentTarget); }}>
                  <span className="corner-x" aria-hidden="true"><b /><b /><b /><b /></span>
                </a>
              );
            })}
          </div>
        </div>
        <div className="fold-rail" aria-hidden="true"><span className="fold-now">{pad2(current + 1)}</span><span className="fold-rule"><span /></span><span>{pad2(count)}</span></div>
        {count > 1 && (
          <div className="fold-nav">
            <button type="button" aria-label={labels.previous} onClick={() => go(current - 1)}><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M3 10l5-5 5 5" /></svg></button>
            <button type="button" aria-label={labels.next} onClick={() => go(current + 1)}><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M3 6l5 5 5-5" /></svg></button>
          </div>
        )}
        <ol className="visually-hidden">
          {caps.map((item, index) => (
            <li key={item.id}><button type="button" onFocus={() => go(index)} onClick={(event) => onOpen(index, -1, event.currentTarget)}>
              {`${item.title}. ${item.how} ${labels.provenIn}: ${item.proofs.map((proof) => proof.title).join(", ")}. ${labels.with}: ${item.tools.map((tool) => tool.name).join(", ")}.`}
            </button></li>
          ))}
        </ol>
        <p className="visually-hidden" aria-live="polite">{cap.title}</p>
      </div>
    </div>
  );
}

/** Where a proof leads: the case study, the role's story, or how this site is built. */
function ProofLink({ proof, props, before }: { proof: Proof; props: CapabilityFoldProps; before?: () => void }) {
  const { labels, site, actions } = props;
  if (proof.kind === "role") {
    return <button type="button" className="capability-proof-go" onClick={() => { before?.(); actions.emit("onRoleOpen", { item: proof.entry, index: proof.index }); }}>{labels.openRole}<span className="visually-hidden">{`: ${proof.title}`}</span> <span aria-hidden="true">↗</span></button>;
  }
  const trigger = proof.kind === "project" ? "onProjectOpen" : "onSiteOpen";
  const payload = proof.kind === "project" ? { item: proof.project, index: proof.index } : undefined;
  const words = proof.kind === "project" ? labels.openProject : (site?.go ?? "");
  return (
    <a className="capability-proof-go" href={actions.href(trigger, payload)} onClick={(event: MouseEvent<HTMLAnchorElement>) => { if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) before?.(); actions.link(trigger, payload)(event); }}>
      {/* Many proofs share these words, so the link's name also says where it goes (WCAG 2.4.4). */}
      {words}{proof.kind === "project" && <span className="visually-hidden">{`: ${proof.title}`}</span>} <span aria-hidden="true">↗</span>
    </a>
  );
}

// The calm version: every capability open, nothing to unfold.
function Flat(props: CapabilityFoldProps & { caps: Cap[] }) {
  const { caps, labels } = props;
  return (
    <ol className="capability-list">
      {caps.map((cap, index) => (
        <li key={cap.id} id={cap.id} className="capability-row">
          <p className="capability-row-number">{`${pad2(index + 1)} / ${pad2(caps.length)} — ${labels.capability}`}</p>
          <div className="capability-row-main">
            <h3>{cap.title}</h3>
            <p>{cap.how}</p>
          </div>
          <div className="capability-row-proofs">
            <p className="capability-label">{labels.provenIn}</p>
            <ul>{cap.proofs.map((proof, k) => <li key={k}><span className="capability-kicker">{proof.kicker}</span><b>{proof.title}</b><span>{proof.line}</span><ProofLink proof={proof} props={props} /></li>)}</ul>
          </div>
          <div className="capability-row-tools">
            <p className="capability-label">{labels.with}</p>
            <ul className="capability-tools">{cap.tools.map((tool) => <li key={tool.name}><strong>{tool.name}</strong><small>{tool.used}</small></li>)}</ul>
          </div>
        </li>
      ))}
    </ol>
  );
}

const focusable = "a[href], button:not([disabled])";

function Sheet(props: CapabilityFoldProps & { caps: Cap[]; sheet: { index: number; hit: number; from: HTMLElement | null }; onClosed: () => void }) {
  const { caps, sheet, labels, kicker, onClosed } = props;
  const cap = caps[sheet.index]!;
  const root = useRef<HTMLDivElement>(null);
  const paper = useRef<HTMLDivElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const [shown, setShown] = useState(false);
  const [thumbs, setThumbs] = useState<string[]>([]);
  const leaving = useRef(false);
  const reduced = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  useEffect(() => {
    document.body.classList.add("overlay-open");
    let cancelled = false;
    const theme = readFoldTheme(root.current ?? document.body);
    void Promise.all(cap.proofs.map(pictureOf)).then((pictures) => { if (!cancelled) setThumbs(pictures.map((picture) => paintEvidenceThumb(picture, theme).toDataURL())); });
    const frame = requestAnimationFrame(() => requestAnimationFrame(() => { setShown(true); close.current?.focus({ preventScroll: true }); }));
    return () => { cancelled = true; cancelAnimationFrame(frame); document.body.classList.remove("overlay-open"); };
  }, [cap]);
  useEffect(() => {
    if (!shown || sheet.hit < 0) return;
    const timer = setTimeout(() => paper.current?.querySelector(`[data-proof="${sheet.hit}"]`)?.scrollIntoView({ block: "start", behavior: reduced ? "auto" : "smooth" }), reduced ? 0 : 380);
    return () => clearTimeout(timer);
  }, [shown, sheet.hit, reduced]);
  const dismiss = (restore = true) => {
    if (leaving.current) return;
    leaving.current = true;
    setShown(false);
    const done = () => { onClosed(); if (restore) sheet.from?.focus({ preventScroll: true }); };
    if (reduced || !restore) done(); else setTimeout(done, 350);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") { event.preventDefault(); dismiss(); return; }
    if (event.key !== "Tab" || !root.current) return;
    const items = [...root.current.querySelectorAll<HTMLElement>(focusable)];
    const first = items[0];
    const last = items[items.length - 1];
    if (!first || !last) return;
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  };
  return createPortal(
    <div ref={root} className="capability-sheet" data-shown={shown ? "" : undefined} role="dialog" aria-modal="true" aria-labelledby="capability-sheet-title" onKeyDown={onKeyDown}>
      <div className="capability-sheet-scrim" onClick={() => dismiss()} />
      <div className="capability-sheet-panel">
        <div ref={paper} className="capability-sheet-paper">
          <div className="capability-sheet-in">
            <div className="capability-sheet-top">
              <span>{`${pad2(sheet.index + 1)} / ${pad2(caps.length)}${kicker ? ` · ${kicker.eyebrow}` : ""}`}</span>
              <button ref={close} type="button" className="capability-sheet-close" aria-label={labels.close} onClick={() => dismiss()}><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M3 3l10 10M13 3 3 13" /></svg></button>
            </div>
            <h3 id="capability-sheet-title">{cap.title}</h3>
            <div className="capability-sheet-story">{cap.story.map((paragraph, k) => <p key={k}>{paragraph}</p>)}</div>
            <p className="capability-label">{labels.provenIn}</p>
            <ol className="capability-sheet-proofs">
              {cap.proofs.map((proof, k) => (
                <li key={k} className="capability-sheet-proof" data-proof={k} data-hit={k === sheet.hit ? "" : undefined}>
                  {thumbs[k] ? <img alt="" src={thumbs[k]} /> : <span className="capability-sheet-thumb" />}
                  <div><span className="capability-kicker">{proof.kicker}</span><b>{proof.title}</b><p>{proof.line}</p></div>
                  <ProofLink proof={proof} props={props} before={() => dismiss(false)} />
                </li>
              ))}
            </ol>
            <p className="capability-label">{labels.with}</p>
            <ul className="capability-tools">{cap.tools.map((tool) => <li key={tool.name}><strong>{tool.name}</strong><small>{tool.used}</small></li>)}</ul>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
