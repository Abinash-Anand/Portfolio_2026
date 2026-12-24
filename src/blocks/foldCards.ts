import type { TechnicalVisualData } from "../app/domain/portfolioData.ts";

// Card faces for the folding carousels (src/blocks/foldDrum.ts), painted once per size onto a 2D canvas and uploaded
// as textures: the Experience role cards (designTaskList.md DS1) and the How I engineer capability cards (DS2), laid
// out as the approved mockups. A wide card (stage wider than 1.35 × its height) lays out in columns; a phone card
// stacks. Every colour and font comes from the theme tokens on the page; the grounds are monochrome (dark, paper,
// tile, sunken or a photo) and orange lands on one thing at a time (the owner's colour rule, 2026-12-24).

export type FoldTone = "photo" | "paper" | "dark" | "tile" | "sunken";

export type FoldTheme = {
  readonly dark: string; readonly light: string; readonly paper: string; readonly ink: string; readonly muted: string;
  readonly line: string; readonly accent: string; readonly tile: string; readonly sunken: string; readonly mask: string;
  readonly deep: string; readonly rule: string; readonly edge: string; readonly mutedDeep: string; readonly mutedLight: string;
  readonly sans: string; readonly mono: string;
};

export function readFoldTheme(element: Element): FoldTheme {
  const style = getComputedStyle(element);
  const token = (name: string) => style.getPropertyValue(name).trim();
  return {
    dark: token("--color-dark"), light: token("--color-light"), paper: token("--color-paper"), ink: token("--color-ink"),
    muted: token("--color-muted"), line: token("--color-line"), accent: token("--color-accent"), tile: token("--color-tile"),
    sunken: token("--color-surface-sunken"), mask: token("--color-mask"), deep: token("--color-gray-58"),
    rule: token("--color-gray-214"), edge: token("--color-gray-207"), mutedDeep: token("--color-gray-85"),
    mutedLight: token("--color-muted"), sans: token("--font-sans"), mono: token("--font-mono"),
  };
}

/** A token colour at an alpha (canvas needs real colours; the tokens are hex or rgb()). */
export function withAlpha(color: string, alpha: number): string {
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(color.trim());
  let rgb: number[] | null = null;
  if (hex) {
    const value = hex[1]!.length === 3 ? hex[1]!.split("").map((c) => c + c).join("") : hex[1]!;
    rgb = [0, 2, 4].map((i) => parseInt(value.slice(i, i + 2), 16));
  } else {
    const match = /(\d+(?:\.\d+)?)\D+(\d+(?:\.\d+)?)\D+(\d+(?:\.\d+)?)/.exec(color);
    if (match) rgb = [Number(match[1]), Number(match[2]), Number(match[3])];
  }
  return rgb ? `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha})` : color;
}

type Ground = { bg: string; fg: string; mut: string; line: string; edge?: string };

/** The capability cards' grounds (DS2): dark, tile and sunken greys, with a hairline edge on the light ones. */
export function capabilityGround(tone: FoldTone, theme: FoldTheme): Ground {
  if (tone === "tile" || tone === "paper") return { bg: tone === "tile" ? theme.tile : theme.paper, fg: theme.ink, mut: theme.muted, line: withAlpha(theme.ink, 0.14), edge: theme.line };
  if (tone === "sunken") return { bg: theme.sunken, fg: theme.ink, mut: theme.mutedDeep, line: withAlpha(theme.ink, 0.16), edge: theme.edge };
  return { bg: theme.dark, fg: theme.light, mut: withAlpha(theme.light, 0.62), line: withAlpha(theme.light, 0.2) };
}

/** The foreground of a card on a tone (the "Read more" chip takes it). */
export const toneIsLight = (tone: FoldTone) => tone === "paper" || tone === "tile" || tone === "sunken";

export function wrapText(g: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines = 99): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (g.measureText(next).width > maxWidth && line) { lines.push(line); line = word; } else line = next;
  }
  lines.push(line);
  if (lines.length > maxLines) {
    lines.length = maxLines;
    let last = lines[maxLines - 1]!;
    while (g.measureText(`${last}…`).width > maxWidth && last.length) last = last.slice(0, -1);
    lines[maxLines - 1] = `${last}…`;
  }
  return lines;
}

function cover(g: CanvasRenderingContext2D, image: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const k = Math.max(w / image.naturalWidth, h / image.naturalHeight);
  const iw = image.naturalWidth * k;
  const ih = image.naturalHeight * k;
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.drawImage(image, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
  g.restore();
}

const canvasOf = (width: number, height: number) => {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return canvas;
};

// ——— Experience role cards (DS1) ———

export type RoleFace = {
  readonly number: string; readonly period: string; readonly tech: string; readonly company: string; readonly role: string;
  readonly year: string; readonly highlights: readonly string[]; readonly tone: FoldTone;
};

/** One role card, `width` × `height` device pixels. `photo` is the ground of a "photo" card. */
export function paintRoleCard(face: RoleFace, width: number, height: number, theme: FoldTheme, photo: HTMLImageElement | null, ratio = 1): HTMLCanvasElement {
  const canvas = canvasOf(width, height);
  const g = canvas.getContext("2d")!;
  const w = canvas.width;
  const h = canvas.height;
  const wide = w / h > 1.35;
  const U = wide ? h / 100 : w / 100;
  // Sizes scale with the card; `floor` (CSS px) keeps small text readable on short screens (owner, 2026-12-24).
  const at = (size: number, floor = 0) => Math.max(size * U, floor * ratio);
  const mono = (size: number, floor = 0) => `500 ${at(size, floor)}px ${theme.mono}`;
  const sans = (weight: number, size: number, floor = 0) => `${weight} ${at(size, floor)}px ${theme.sans}`;
  const pad = wide ? 6 * U : 7 * U;
  if (face.tone === "photo") {
    g.fillStyle = theme.mask; g.fillRect(0, 0, w, h);
    if (photo) {
      const k = Math.max(w / photo.naturalWidth, h / photo.naturalHeight) * 1.08;
      g.drawImage(photo, (w - photo.naturalWidth * k) / 2, (h - photo.naturalHeight * k) * 0.4, photo.naturalWidth * k, photo.naturalHeight * k);
    }
    const shade = g.createLinearGradient(0, 0, w, 0);
    shade.addColorStop(0, withAlpha(theme.mask, 0.88)); shade.addColorStop(0.75, withAlpha(theme.mask, 0.45)); shade.addColorStop(1, withAlpha(theme.mask, 0.3));
    g.fillStyle = shade; g.fillRect(0, 0, w, h);
  } else {
    g.fillStyle = face.tone === "paper" ? theme.paper : face.tone === "tile" ? theme.tile : face.tone === "sunken" ? theme.sunken : theme.dark;
    g.fillRect(0, 0, w, h);
  }
  const fg = toneIsLight(face.tone) ? theme.ink : theme.light;
  g.fillStyle = fg; g.strokeStyle = fg;
  // The year in outline, large, on the right.
  g.save(); g.globalAlpha = 0.22; g.lineWidth = Math.max(1, U * 0.25); g.font = sans(500, wide ? 62 : 44); g.textAlign = "right"; g.textBaseline = "alphabetic";
  g.strokeText(face.year, w - pad * 0.6, wide ? h * 0.62 : h * 0.32); g.restore();
  // Number and dates; the technologies on the right.
  g.font = mono(wide ? 2.6 : 3.6, 13); g.globalAlpha = 0.75; g.textBaseline = "top";
  g.fillText(`${face.number} — ${face.period.toUpperCase()}`, pad, pad);
  g.textAlign = "right"; if (wide) g.fillText(face.tech.toUpperCase(), w - pad, pad); g.textAlign = "left"; g.globalAlpha = 1;
  // Company and role.
  g.textBaseline = "alphabetic";
  const base = wide ? h * 0.4 : h * 0.46;
  // The company is set large; a long name shrinks to fit the card rather than run off it.
  const companySize = wide ? 14 : 15;
  g.font = sans(500, companySize);
  const companyRoom = wide ? w * 0.62 : w - 2 * pad;
  const companyWidth = g.measureText(face.company).width;
  if (companyWidth > companyRoom) g.font = sans(500, companySize * companyRoom / companyWidth);
  g.fillText(face.company, pad - U * 0.6, base);
  g.font = sans(400, wide ? 4.6 : 5.2, 17); g.globalAlpha = 0.72;
  const roleStep = Math.max((wide ? 5.8 : 6.6) * U, at(wide ? 4.6 : 5.2, 17) * 1.3);
  wrapText(g, face.role, wide ? w * 0.5 : w - 2 * pad).forEach((line, k) => g.fillText(line, pad, base + (wide ? 8 : 9) * U + k * roleStep));
  g.globalAlpha = 1;
  if (!wide) { g.font = mono(3.4, 12.5); g.globalAlpha = 0.7; g.fillText(face.tech.toUpperCase(), pad, h * 0.46 + 25 * U); g.globalAlpha = 1; }
  // Highlights: columns on a wide card, rows on a phone; a leading figure is set large, the first one in the accent.
  const highlights = face.highlights.slice(0, 3);
  const cols = highlights.length;
  const top = h * 0.66;
  const colW = wide ? (w - 2 * pad) / Math.max(1, cols) : w - 2 * pad;
  highlights.forEach((text, k) => {
    const x = wide ? pad + k * colW : pad;
    const y = wide ? top : top + k * (h * 0.34 / cols);
    g.globalAlpha = 0.3; g.fillRect(x, y, wide ? colW - 3 * U : colW, Math.max(1, U * 0.14)); g.globalAlpha = 1;
    const figure = /^(\S*\d\S*)\s+(.*)$/.exec(text);
    if (wide) {
      g.font = mono(2.4, 12); g.globalAlpha = 0.6; g.textBaseline = "top"; g.fillText(String(k + 1).padStart(2, "0"), x, y + 2.4 * U); g.globalAlpha = 1;
      if (figure) {
        g.font = sans(500, 10); if (k === 0) g.fillStyle = theme.accent; g.fillText(figure[1]!, x, y + 6 * U); g.fillStyle = fg;
        const step = Math.max(4.6 * U, at(3.6, 16) * 1.35);
        g.font = sans(400, 3.6, 16); g.globalAlpha = 0.8; wrapText(g, figure[2]!, colW - 6 * U).forEach((line, j) => g.fillText(line, x, y + 18.5 * U + j * step)); g.globalAlpha = 1;
      } else { g.font = sans(500, 4.6, 17); wrapText(g, text, colW - 6 * U).forEach((line, j) => g.fillText(line, x, y + 6.5 * U + j * Math.max(5.8 * U, at(4.6, 17) * 1.3))); }
    } else {
      g.textBaseline = "top";
      if (figure) {
        g.font = sans(600, 6.4); if (k === 0) g.fillStyle = theme.accent; g.fillText(figure[1]!, x, y + 2.4 * U); g.fillStyle = fg;
        const mw = g.measureText(`${figure[1]} `).width;
        g.font = sans(400, 4.4, 15); g.globalAlpha = 0.8; g.fillText(figure[2]!, x + mw, y + 3.8 * U); g.globalAlpha = 1;
      } else { g.font = sans(500, 4.6, 16); g.fillText(text, x, y + 3 * U); }
    }
    g.textBaseline = "alphabetic";
  });
  return canvas;
}

// ——— How I engineer capability cards (DS2) ———

/** What a proof tile shows: a picture, or one of the drawings (from a project's technical visual, a role's figure, or
 * the site's grid). */
export type EvidencePicture =
  | { readonly kind: "image"; readonly image: HTMLImageElement | null }
  | { readonly kind: "visual"; readonly visual: TechnicalVisualData }
  | { readonly kind: "metric"; readonly figure: string }
  | { readonly kind: "grid" };

export type ProofFace = { readonly kicker: string; readonly title: string; readonly line: string; readonly picture: EvidencePicture };
export type CapabilityFace = {
  readonly number: string; readonly title: string; readonly how: string; readonly proofs: readonly ProofFace[];
  readonly tools: readonly { readonly name: string; readonly used: string }[]; readonly tone: FoldTone;
};
export type CapabilityLabels = { readonly capability: string; readonly provenIn: string; readonly with: string };
/** A proof tile's place on the card, in CSS px from the card's top left: the links laid over it. */
export type ProofSpot = { readonly x: number; readonly y: number; readonly width: number; readonly height: number };

const sentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();

/** A proof picture at (x, y), `w` × `h` device pixels; `U` is the card's type unit. */
export function paintEvidence(g: CanvasRenderingContext2D, picture: EvidencePicture, x: number, y: number, w: number, h: number, U: number, theme: FoldTheme) {
  const sans = (weight: number, size: number) => `${weight} ${size * U}px ${theme.sans}`;
  const dot = (cx: number, cy: number, r: number, fill: string) => { g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fillStyle = fill; g.fill(); };
  if (picture.kind === "image") {
    g.fillStyle = theme.mask; g.fillRect(x, y, w, h);
    if (picture.image) cover(g, picture.image, x, y, w, h);
    g.fillStyle = withAlpha(theme.mask, 0.25); g.fillRect(x, y, w, h);
    return;
  }
  if (picture.kind === "metric") {
    g.fillStyle = theme.ink; g.fillRect(x, y, w, h);
    g.fillStyle = withAlpha(theme.light, 0.3);
    for (let k = x + w * 0.06; k < x + w; k += w * 0.08) g.fillRect(k, y + h * 0.12, Math.max(1, U * 0.12), h * 0.12);
    g.fillStyle = theme.accent; g.font = sans(500, 4.4); g.fillText(picture.figure, x + w * 0.06, y + h * 0.86);
    return;
  }
  if (picture.kind === "grid") {
    g.fillStyle = theme.dark; g.fillRect(x, y, w, h);
    g.fillStyle = withAlpha(theme.light, 0.12);
    const cell = h * 0.16;
    for (let k = x; k < x + w; k += cell) g.fillRect(k, y, 1, h);
    for (let k = y; k < y + h; k += cell) g.fillRect(x, k, w, 1);
    g.fillStyle = theme.accent; g.font = `500 ${4 * U}px ${theme.mono}`; g.fillText("{ }", x + w * 0.06, y + h * 0.86);
    return;
  }
  const visual = picture.visual;
  if (visual.kind === "radar") {
    g.fillStyle = theme.rule; g.fillRect(x, y, w, h);
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    g.strokeStyle = withAlpha(theme.ink, 0.28); g.lineWidth = Math.max(1, U * 0.12);
    for (let r = h * 0.18; r < w; r += h * 0.18) { g.beginPath(); g.arc(x + w * 0.7, y + h * 0.45, r, 0, Math.PI * 2); g.stroke(); }
    g.restore();
    dot(x + w * 0.7, y + h * 0.45, h * 0.05, theme.accent);
    g.fillStyle = theme.ink; g.font = sans(500, 2.6); g.fillText(sentence(visual.label), x + w * 0.06, y + h * 0.88);
    return;
  }
  // Events on a bus (nodes), and the same family for a pipeline or retrieval chain: dots on a dark ground.
  g.fillStyle = theme.dark; g.fillRect(x, y, w, h);
  if (visual.kind === "pipeline" || visual.kind === "retrieval") {
    g.fillStyle = theme.deep; g.fillRect(x + w * 0.2, y + h * 0.375, w * 0.6, Math.max(1, h * 0.03));
    [[0.2, theme.light], [0.5, theme.accent], [0.8, theme.light]].forEach(([a, c]) => dot(x + w * Number(a), y + h * 0.39, h * 0.06, String(c)));
    g.fillStyle = theme.light; g.font = sans(500, 2.6);
    g.fillText(`${sentence(visual.labels[0]!)} → ${sentence(visual.labels[visual.labels.length - 1]!)}`, x + w * 0.06, y + h * 0.88);
    return;
  }
  g.fillStyle = theme.deep; g.fillRect(x, y + h * 0.55, w, h * 0.08);
  [[0.22, 0.38, theme.accent], [0.48, 0.3, theme.light], [0.74, 0.4, theme.light]].forEach(([a, b, c]) => dot(x + w * Number(a), y + h * Number(b), h * 0.06, String(c)));
  g.fillStyle = theme.light; g.font = sans(500, 2.6); g.fillText(`${sentence(visual.label)} →`, x + w * 0.06, y + h * 0.88);
}

/** A proof picture on its own (the detail sheet's thumbnails), 440 × 275 like the mockup. */
export function paintEvidenceThumb(picture: EvidencePicture, theme: FoldTheme): HTMLCanvasElement {
  const canvas = canvasOf(440, 275);
  paintEvidence(canvas.getContext("2d")!, picture, 0, 0, 440, 275, 6, theme);
  return canvas;
}

/** One capability card, `width` × `height` device pixels at `ratio`; returns the canvas and its proof tiles' places. */
export function paintCapabilityCard(face: CapabilityFace, labels: CapabilityLabels, width: number, height: number, ratio: number, theme: FoldTheme): { canvas: HTMLCanvasElement; spots: ProofSpot[] } {
  const canvas = canvasOf(width, height);
  const g = canvas.getContext("2d")!;
  const w = canvas.width;
  const h = canvas.height;
  const wide = w / h > 1.35;
  const G = capabilityGround(face.tone, theme);
  const U = wide ? h / 100 : w / 100;
  const spots: ProofSpot[] = [];
  // Sizes scale with the card; `floor` (CSS px) keeps small text readable on short screens (owner, 2026-12-24).
  const at = (size: number, floor = 0) => Math.max(size * U, floor * ratio);
  const mono = (size: number, floor = 0) => `500 ${at(size, floor)}px ${theme.mono}`;
  const sans = (weight: number, size: number, floor = 0) => `${weight} ${at(size, floor)}px ${theme.sans}`;
  const pad = wide ? 5.5 * U : 6 * U;
  g.fillStyle = G.bg; g.fillRect(0, 0, w, h);
  if (G.edge) { g.strokeStyle = G.edge; g.lineWidth = Math.max(1, ratio); g.strokeRect(g.lineWidth / 2, g.lineWidth / 2, w - g.lineWidth, h - g.lineWidth); }
  g.textBaseline = "alphabetic";
  const label = (text: string, x: number, y: number) => { g.font = mono(wide ? 2.3 : 3.3, 12); g.fillStyle = G.mut; g.fillText(text.toUpperCase(), x, y); };
  label(`${face.number} — ${labels.capability}`, pad, pad + 2 * U);
  if (wide) {
    const LW = w * 0.42;
    g.font = sans(500, 8.6); g.fillStyle = G.fg;
    let y = pad + 14 * U;
    wrapText(g, face.title, LW).forEach((line) => { g.fillText(line, pad - U * 0.4, y); y += 9.6 * U; });
    const ty = h * 0.71;
    const howStep = Math.max(5 * U, at(3.5, 17) * 1.4);
    g.font = sans(400, 3.5, 17); g.fillStyle = G.mut; y += 2.2 * U;
    const howLines = Math.max(1, Math.min(6, Math.floor((ty - 4 * U - y) / howStep) + 1));
    wrapText(g, face.how, LW, howLines).forEach((line) => { g.fillText(line, pad, y); y += howStep; });
    // Proven in: tiles on the right.
    const x0 = w * 0.5;
    const RW = w - pad - x0;
    const k = Math.max(1, face.proofs.length);
    const gap = 2.4 * U;
    const tw = (RW - (k - 1) * gap) / k;
    const ph = Math.min(tw * 0.56, 24 * U);
    const py = pad + 8 * U;
    label(labels.provenIn, x0, pad + 5.6 * U);
    face.proofs.forEach((proof, j) => {
      const x = x0 + j * (tw + gap);
      paintEvidence(g, proof.picture, x, py, tw, ph, U, theme);
      g.strokeStyle = G.line; g.lineWidth = Math.max(1, ratio); g.strokeRect(x + g.lineWidth / 2, py + g.lineWidth / 2, tw - g.lineWidth, ph - g.lineWidth);
      const kickerY = py + ph + Math.max(3.6 * U, at(2.1, 11.5) * 1.5);
      const titleY = kickerY + Math.max(4 * U, at(3.2, 16) * 1.25);
      const lineStep = Math.max(3.5 * U, at(2.6, 14) * 1.35);
      g.fillStyle = G.mut; g.font = mono(2.1, 11.5); g.fillText(proof.kicker.toUpperCase(), x, kickerY);
      g.fillStyle = G.fg; g.font = sans(500, 3.2, 16); g.fillText(proof.title, x, titleY);
      g.textAlign = "right"; g.fillText("↗", x + tw, titleY); g.textAlign = "left";
      g.fillStyle = G.mut; g.font = sans(400, 2.6, 14);
      let ly = titleY + Math.max(3.6 * U, at(2.6, 14) * 1.45);
      const proofLines = Math.max(1, Math.min(3, Math.floor((ty - 3 * U - ly) / lineStep) + 1));
      wrapText(g, proof.line, tw, proofLines).forEach((line) => { g.fillText(line, x, ly); ly += lineStep; });
      spots.push({ x: x / ratio, y: py / ratio, width: tw / ratio, height: (ly - py) / ratio });
    });
    // With: the tools across the bottom, where each was used.
    g.fillStyle = G.line; g.fillRect(pad, ty, w - 2 * pad, Math.max(1, U * 0.14));
    label(labels.with, pad, ty + 4.4 * U);
    const cols = 4;
    const cw = (w - 2 * pad) / cols;
    face.tools.slice(0, 8).forEach((tool, j) => {
      const x = pad + (j % cols) * cw;
      const yy = ty + 10 * U + Math.floor(j / cols) * 9 * U;
      g.fillStyle = G.fg; g.font = sans(500, 3.2, 15); g.fillText(tool.name, x, yy);
      g.fillStyle = G.mut; g.font = sans(400, 2.5, 13.5); g.fillText(tool.used, x, yy + Math.max(3.8 * U, at(2.5, 13.5) * 1.35));
    });
  } else {
    g.font = sans(500, 8.4); g.fillStyle = G.fg;
    let y = pad + 14 * U;
    wrapText(g, face.title, w - 2 * pad).forEach((line) => { g.fillText(line, pad - U * 0.4, y); y += 9.2 * U; });
    g.font = sans(400, 4.3, 16); g.fillStyle = G.mut; y += 1.5 * U;
    wrapText(g, face.how, w - 2 * pad, 3).forEach((line) => { g.fillText(line, pad, y); y += Math.max(5.9 * U, at(4.3, 16) * 1.4); });
    // Everything stays clear of the "Read more" chip in the bottom corner (about 64 CSS px); on a short card a proof or
    // the tools that do not fit are left to the detail sheet, which lists them all.
    const floorY = h - 64 * ratio;
    y += 3 * U; label(labels.provenIn, pad, y); y += 3 * U;
    face.proofs.forEach((proof) => {
      const top = y;
      const blockEnd = y + Math.max(6 * U, at(4.6, 17) * 1.3) + Math.max(4.4 * U, at(3.7, 14) * 1.45) + at(3.7, 14) * 0.3;
      if (blockEnd > floorY) { y = Math.max(y, floorY + 1); return; }
      g.fillStyle = G.line; g.fillRect(pad, y, w - 2 * pad, Math.max(1, U * 0.2));
      const titleY = y + Math.max(6 * U, at(4.6, 17) * 1.3);
      const lineY = titleY + Math.max(4.4 * U, at(3.7, 14) * 1.45);
      g.fillStyle = G.fg; g.font = sans(500, 4.6, 17); g.fillText(proof.title, pad, titleY);
      g.textAlign = "right"; g.fillText("↗", w - pad, titleY); g.textAlign = "left";
      g.fillStyle = G.mut; g.font = sans(400, 3.7, 14); g.fillText(wrapText(g, proof.line, w - 2 * pad, 1)[0]!, pad, lineY);
      y = lineY + 2.6 * U;
      spots.push({ x: pad / ratio, y: top / ratio, width: (w - 2 * pad) / ratio, height: (y - top - U) / ratio });
    });
    const usedRoom = Math.max(3.8 * U, at(3.4, 13.5) * 1.35);
    if (y + 4.5 * U + 8 * U + usedRoom > floorY) return { canvas, spots };
    y += 4.5 * U; label(labels.with, pad, y); y += 3 * U;
    // Up to six tools, two a row, kept clear of the "Read more" chip in the bottom corner (about 64 CSS px).
    face.tools.slice(0, 6).forEach((tool, j) => {
      const x = pad + (j % 2) * (w - 2 * pad) / 2;
      const usedGap = Math.max(3.8 * U, at(3.4, 13.5) * 1.35);
      const yy = y + 5 * U + Math.floor(j / 2) * Math.max(9.4 * U, usedGap + at(4.2, 15) * 1.6);
      if (yy + usedGap > floorY) return;
      g.fillStyle = G.fg; g.font = sans(500, 4.2, 15); g.fillText(tool.name, x, yy);
      g.fillStyle = G.mut; g.font = sans(400, 3.4, 13.5); g.fillText(tool.used, x, yy + usedGap);
    });
  }
  return { canvas, spots };
}
