// Layout guard shared by `pnpm ux:check` and `pnpm ux:sheets` (redesignTaskList.md F.0).
//
// Runs in the page (pass to page.evaluate). Two probes:
// - overflowProbe(): text and boxes that reach past the viewport's left or right edge, past a clipping ancestor (the
//   text is cut off) or past their own box (a word or title too wide for its column spills into the gutter). Horizontal scrollers (overflow-x auto/scroll) are allowed to hold wider content.
// - overlapProbe(): text boxes (line boxes, not element boxes) of different page sections that cover each other at the
//   current scroll position. Fixed and sticky chrome (navbar, overlay bar, contents index) is left out: it is meant to
//   sit over content; so is a pinned scene's held stage where a later section covers it.
//
// "Section" = a block of a page section (`main > section > *`, so a section header and the principles block of the
// same section count apart), or the footer, and a direct child part of an open case study or
// event page (`.overlay.open article > *`, `.cs-part`).

import { readFileSync } from "node:fs";
import { resolve } from "node:path";

/** Node-side: case-study and event pages of the built content (overlays opened by URL). */
export function detailRoutes(root) {
  try {
    const { document } = JSON.parse(readFileSync(resolve(root, "src/app/generated/portfolio.json"), "utf8"));
    const projects = (document.projects ?? []).filter((project) => !project.metadata?.hidden && project.metadata?.summary?.trim()).map((project) => `/projects/${project.slug}`);
    const events = (document.events ?? []).filter((event) => !event.hidden && !event.metadata?.hidden).map((event) => `/events/${event.slug}`);
    return [...projects, ...events];
  } catch { return []; }
}

/** Browser-side: returns {overflow:[...], scrollWidth, width}. Pure DOM reads. */
export function overflowProbe() {
  const width = document.documentElement.clientWidth;
  const root = document.querySelector(".overlay.open .overlay-scroll") ?? document.body;
  const hidden = (el) => {
    for (let node = el; node && node !== document.documentElement; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === "none" || style.visibility === "hidden" || Number(style.opacity) === 0) return true;
      if (node.getAttribute("aria-hidden") === "true" || node.classList.contains("visually-hidden")) return true;
      if (style.clipPath === "inset(50%)") return true;
    }
    return false;
  };
  /** The nearest ancestor that scrolls horizontally (allowed) or clips (text cut off). */
  const container = (el) => {
    for (let node = el.parentElement; node && node !== document.body; node = node.parentElement) {
      if (node === root) return null; // the overlay's own scroller is the page: wider content there is overflow
      const style = getComputedStyle(node);
      if (style.overflowX === "auto" || style.overflowX === "scroll") return { kind: "scroller", node };
      if (style.overflowX === "hidden" || style.overflowX === "clip") return { kind: "clip", node };
    }
    return null;
  };
  const label = (el) => {
    const cls = typeof el.className === "string" && el.className.trim() ? "." + el.className.trim().split(/\s+/).slice(0, 2).join(".") : "";
    return `${el.tagName.toLowerCase()}${cls}`;
  };
  const found = [];
  const seen = new Set();
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let text = walker.nextNode(); text; text = walker.nextNode()) {
    if (!text.textContent.trim()) continue;
    const el = text.parentElement;
    if (!el || seen.has(el) || hidden(el)) continue;
    const range = document.createRange();
    range.selectNodeContents(text);
    const rects = [...range.getClientRects()].filter((rect) => rect.width > 0 && rect.height > 0);
    if (!rects.length) continue;
    const left = Math.min(...rects.map((rect) => rect.left));
    const right = Math.max(...rects.map((rect) => rect.right));
    const box = container(el);
    if (box?.kind === "scroller") continue;
    let limitLeft = 0, limitRight = width, why = "viewport";
    if (box?.kind === "clip") {
      const clip = box.node.getBoundingClientRect();
      limitLeft = Math.max(0, clip.left); limitRight = Math.min(width, clip.right); why = `clipped by ${label(box.node)}`;
    }
    // Text wider than its own box (an unbreakable word, a title too large for the column) spills into the gutter.
    const own = el.getBoundingClientRect();
    const ownStyle = getComputedStyle(el);
    if (ownStyle.display !== "inline" && own.width > 0 && right - (own.right - parseFloat(ownStyle.paddingRight)) > 1) {
      limitLeft = Math.max(limitLeft, own.left); limitRight = Math.min(limitRight, own.right - parseFloat(ownStyle.paddingRight)); why = "wider than its box";
    }
    const over = Math.max(right - limitRight, limitLeft - left);
    if (over > 1) {
      seen.add(el);
      found.push({ element: label(el), text: text.textContent.trim().slice(0, 40), px: Math.round(over), why });
    }
  }
  // Boxes (images, buttons, rules) wider than the viewport that nothing clips.
  for (const el of root.querySelectorAll("img, video, picture, svg, canvas, button, a, input, table, pre, hr, ul, ol, figure")) {
    if (seen.has(el) || hidden(el)) continue;
    const rect = el.getBoundingClientRect();
    if (!rect.width) continue;
    const box = container(el);
    if (box) continue;
    const over = Math.max(rect.right - width, -rect.left);
    if (over > 1) found.push({ element: label(el), text: (el.textContent ?? "").trim().slice(0, 40), px: Math.round(over), why: "box" });
  }
  return { width, scrollWidth: Math.max(document.documentElement.scrollWidth, root === document.body ? 0 : root.scrollWidth + (width - root.clientWidth)), overflow: found.slice(0, 20), count: found.length };
}

/** Browser-side: text line boxes of different sections that overlap in the viewport right now. */
export function overlapProbe() {
  const overlay = document.querySelector(".overlay.open article");
  const sectionOf = (el) => {
    if (overlay) {
      const part = el.closest(".cs-part");
      if (part) return part.id || "part";
      for (let node = el; node && node !== overlay; node = node.parentElement) if (node.parentElement === overlay) return `${node.tagName.toLowerCase()}.${node.className}`;
      return null;
    }
    for (let node = el; node && node !== document.body; node = node.parentElement) {
      // A block: a direct child of a top-level page section (header, principles, matrix, education, …).
      if (node.parentElement?.parentElement?.tagName === "MAIN") {
        const key = (n) => n.id || `${n.tagName.toLowerCase()}.${String(n.className).trim().split(/\s+/)[0] ?? ""}`;
        return `${key(node.parentElement)} > ${key(node)}#${[...node.parentElement.children].indexOf(node)}`;
      }
      if (node.parentElement?.tagName === "MAIN") return node.id || `${node.tagName.toLowerCase()}.${node.className}`;
      if (node.tagName === "FOOTER" || node.classList?.contains("page-links--footer")) return "footer";
    }
    return null;
  };
  const excluded = (el) => {
    for (let node = el; node && node !== document.documentElement; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === "none" || style.visibility === "hidden" || Number(style.opacity) < 0.05) return true;
      if (node.getAttribute("aria-hidden") === "true" || node.classList.contains("visually-hidden")) return true;
      if (style.position === "fixed" && !node.classList.contains("overlay")) return true;
      if (style.position === "sticky" && node.tagName === "NAV") return true;
    }
    return false;
  };
  const root = overlay ?? document.querySelector("main") ?? document.body;
  const boxes = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let text = walker.nextNode(); text; text = walker.nextNode()) {
    if (!text.textContent.trim()) continue;
    const el = text.parentElement;
    const section = el && sectionOf(el);
    if (!section) continue;
    const range = document.createRange();
    range.selectNodeContents(text);
    // A pinned scene's held stage (src/primitives/PinnedScene.tsx) is meant to be covered by the section that rises
    // over it (the Products sheet over the hero, B01): its text under something from outside the scene is hidden, not
    // overlapping. Any other overlap still counts.
    const track = el?.closest(".pinned-track");
    const stage = track?.querySelector(":scope > .pinned-stage");
    // A held section (sheet rise, src/engine/motion.ts) is likewise covered by the section rising over it.
    const holder = el?.closest("[data-held]");
    const held = holder && getComputedStyle(holder).position === "sticky" ? holder : null;
    const pinned = (stage && getComputedStyle(stage).position === "sticky" ? track : null) ?? held;
    const covered = (rect) => {
      if (!pinned) return false;
      const top = document.elementFromPoint((rect.left + rect.right) / 2, (rect.top + rect.bottom) / 2);
      return Boolean(top && !pinned.contains(top) && !top.contains(pinned));
    };
    // Text is measured where it can be seen: an ancestor that clips (overflow hidden or clip) cuts its box, so a large
    // line drawn past the edge of its own band (the contact pull-back) is not counted where it is cut off.
    const clip = { left: -Infinity, top: -Infinity, right: Infinity, bottom: Infinity };
    for (let node = el?.parentElement; node && node !== document.body; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.overflowX === "visible" && style.overflowY === "visible") continue;
      const box = node.getBoundingClientRect();
      if (style.overflowX !== "visible") { clip.left = Math.max(clip.left, box.left); clip.right = Math.min(clip.right, box.right); }
      if (style.overflowY !== "visible") { clip.top = Math.max(clip.top, box.top); clip.bottom = Math.min(clip.bottom, box.bottom); }
    }
    const visible = (rect) => {
      const left = Math.max(rect.left, clip.left), right = Math.min(rect.right, clip.right);
      const top = Math.max(rect.top, clip.top), bottom = Math.min(rect.bottom, clip.bottom);
      return { left, right, top, bottom, width: right - left, height: bottom - top };
    };
    const rects = [...range.getClientRects()].map(visible).filter((rect) => rect.width > 1 && rect.height > 1 && rect.bottom > 0 && rect.top < innerHeight && !covered(rect));
    if (!rects.length || excluded(el)) continue;
    for (const rect of rects) boxes.push({ section, rect, held, text: text.textContent.trim().slice(0, 40) });
  }
  const hits = [];
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i], b = boxes[j];
      if (a.section === b.section) continue;
      const w = Math.min(a.rect.right, b.rect.right) - Math.max(a.rect.left, b.rect.left);
      const h = Math.min(a.rect.bottom, b.rect.bottom) - Math.max(a.rect.top, b.rect.top);
      // Where a held section's line runs under the edge of the sheet rising over it, only the part outside counts.
      const under = (box) => {
        if (!box.held) return false;
        const top = document.elementFromPoint(Math.max(a.rect.left, b.rect.left) + w / 2, Math.max(a.rect.top, b.rect.top) + h / 2);
        return Boolean(top && !box.held.contains(top));
      };
      if (w > 2 && h > 2 && !under(a) && !under(b)) hits.push({ a: `${a.section}: ${a.text}`, b: `${b.section}: ${b.text}`, px: Math.round(Math.min(w, h)) });
    }
  }
  return hits;
}
