import type { MediaRef, TechnicalVisualData } from "../app/domain/portfolioData.ts";
import { mediaSrc } from "./Media.tsx";

// Card pictures for the curved work strip (src/blocks/curveStrip.ts). A project with media shows it (a video shows its
// poster); one without is drawn: the same technical diagram as TechnicalVisual, on a dark or paper ground in turn,
// with the title and the diagram's label. Every colour and font comes from the theme tokens on the page.

/** What a card picture needs: a project, or an event dressed as one (its photo or its project's, its title). */
export type Poster = { metadata: { title: string; media?: MediaRef }; visual: TechnicalVisualData };

export type PosterTheme = { dark: string; light: string; paper: string; ink: string; muted: string; accent: string; sans: string; mono: string };

export function readPosterTheme(element: Element): PosterTheme {
  const style = getComputedStyle(element);
  const token = (name: string) => style.getPropertyValue(name).trim();
  return {
    dark: token("--color-dark"), light: token("--color-light"), paper: token("--color-paper"), ink: token("--color-ink"),
    muted: token("--color-muted"), accent: token("--color-accent"), sans: token("--font-sans"), mono: token("--font-mono"),
  };
}

/** The colour of a token as 0–1 RGB, for shader uniforms. */
export function tokenRgb(element: Element, name: string): [number, number, number] {
  const probe = document.createElement("span");
  probe.style.color = `var(${name})`;
  element.appendChild(probe);
  const match = /(\d+(?:\.\d+)?)\D+(\d+(?:\.\d+)?)\D+(\d+(?:\.\d+)?)/.exec(getComputedStyle(probe).color);
  probe.remove();
  return match ? [Number(match[1]) / 255, Number(match[2]) / 255, Number(match[3]) / 255] : [1, 1, 1];
}

const images = new Map<string, Promise<HTMLImageElement | null>>();
export function loadImage(src: string): Promise<HTMLImageElement | null> {
  let pending = images.get(src);
  if (!pending) {
    pending = new Promise((resolve) => {
      const image = new Image();
      // WebGL refuses a picture from another host (the R2 media domain) unless it was loaded with CORS: without this the
      // canvas is tainted and the strip draws nothing. A host that does not allow it fails the load instead, and the
      // card is drawn as its diagram, like a project without media.
      image.crossOrigin = "anonymous";
      image.decoding = "async";
      image.onload = () => resolve(image);
      image.onerror = () => resolve(null);
      image.src = src;
    });
    images.set(src, pending);
  }
  return pending;
}

export const posterSource = (project: Poster) => (project.metadata.media ? mediaSrc(project.metadata.media) : "");

function cover(g: CanvasRenderingContext2D, image: HTMLImageElement, width: number, height: number, zoom: number) {
  const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight) * zoom;
  const w = image.naturalWidth * scale;
  const h = image.naturalHeight * scale;
  g.drawImage(image, (width - w) / 2, (height - h) / 2, w, h);
}

function diagram(g: CanvasRenderingContext2D, visual: TechnicalVisualData, u: number, w: number, h: number, ink: string, accent: string, muted: string, mono: string, hover: boolean) {
  g.strokeStyle = ink;
  g.lineWidth = Math.max(1, u * 0.22);
  const dot = (x: number, y: number, r: number, fill: string) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = fill; g.fill(); };
  const label = (text: string, x: number, y: number, size = 2.1) => { g.font = `500 ${size * u}px ${mono}`; g.fillStyle = muted; g.fillText(text.toUpperCase(), x, y); };
  if (visual.kind === "pipeline") {
    const y = h * 0.6;
    const xs = [16, 50, 84].map((x) => x * u);
    g.globalAlpha = 0.5; g.beginPath(); g.moveTo(xs[0]!, y); g.lineTo(xs[2]!, y); g.stroke(); g.globalAlpha = 1;
    xs.forEach((x, i) => { dot(x, y, (hover && i === 1 ? 3.6 : 2.8) * u, i === 1 ? accent : ink); label(visual.labels[i]!, x - 6 * u, y + 9 * u); });
  } else if (visual.kind === "radar") {
    const cx = w * 0.64;
    const cy = h * 0.58;
    g.globalAlpha = 0.35;
    for (let r = 6; r <= 36; r += 10) { g.beginPath(); g.arc(cx, cy, r * u, 0, Math.PI * 2); g.stroke(); }
    g.globalAlpha = 1;
    const a = hover ? -0.4 : -0.9;
    g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, 36 * u, a, a + 0.7); g.closePath();
    g.globalAlpha = 0.35; g.fillStyle = accent; g.fill(); g.globalAlpha = 1;
    [[0.1, 20], [1.9, 14], [3.4, 28], [4.6, 9], [-0.5, 30]].forEach(([t, r], i) => dot(cx + Math.cos(t!) * r! * u, cy + Math.sin(t!) * r! * u, 1.3 * u, i === 4 ? accent : ink));
    label(visual.label, 6 * u, 20 * u);
  } else if (visual.kind === "retrieval") {
    const y = h * 0.6;
    visual.labels.forEach((text, i) => {
      const x = (12 + i * 25) * u;
      g.globalAlpha = 0.6; g.strokeRect(x - 7 * u, y - 5 * u, 14 * u, 10 * u); g.globalAlpha = 1;
      if (i < 3) { g.beginPath(); g.moveTo(x + 7 * u, y); g.lineTo(x + 18 * u, y); g.stroke(); }
      if (hover && i === 3) dot(x, y, 1.6 * u, accent);
      label(text, x - 7 * u, y + 11 * u, 1.8);
    });
  } else {
    const y = h * 0.6;
    g.globalAlpha = 0.6; g.strokeRect(14 * u, y - 3 * u, 72 * u, 6 * u); g.globalAlpha = 1;
    label(visual.label, 17 * u, y + 0.8 * u, 2);
    [[20, -13], [38, -17], [58, -14], [78, -12], [28, 12], [50, 15], [72, 13]].forEach(([x, dy], i) => {
      const yy = y + dy! * u;
      g.globalAlpha = 0.5; g.beginPath(); g.moveTo(x! * u, yy); g.lineTo(x! * u, y + (dy! < 0 ? -3 : 3) * u); g.stroke(); g.globalAlpha = 1;
      dot(x! * u, yy, (hover && i === 2 ? 3.2 : 2.4) * u, i === 2 ? accent : ink);
    });
  }
}

/** One card picture, `width` × `height` device pixels; `hover` is the centre card's preview state. */
export function paintPoster(project: Poster, index: number, width: number, height: number, theme: PosterTheme, image: HTMLImageElement | null, hover: boolean): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext("2d")!;
  const u = width / 100;
  if (image) {
    g.fillStyle = theme.dark;
    g.fillRect(0, 0, width, height);
    cover(g, image, width, height, hover ? 1.05 : 1);
    return canvas;
  }
  const darkGround = index % 2 === 0;
  const ground = darkGround ? theme.dark : theme.paper;
  const ink = darkGround ? theme.light : theme.ink;
  g.fillStyle = ground;
  g.fillRect(0, 0, width, height);
  g.fillStyle = ink;
  g.font = `500 ${6.2 * u}px ${theme.sans}`;
  g.fillText(project.metadata.title, 6 * u, 12 * u);
  diagram(g, project.visual, u, width, height, ink, theme.accent, theme.muted, theme.mono, hover);
  return canvas;
}
