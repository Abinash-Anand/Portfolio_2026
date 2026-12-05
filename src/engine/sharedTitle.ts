// Shared-element title (redesign SPEC §2.3). On click, a list row puts a copy of its title on top of the page, exactly
// where the title was; the page that opens takes it once and animates it into its own header. Only for a fine pointer
// without reduced motion; phones and reduced motion keep the plain opening. The overlay fades instead of sliding while
// this runs (`html[data-shared-open]` in the stylesheet), so the header does not move under the travelling title.

type SharedTitle = { readonly copy: HTMLElement; readonly rect: DOMRect; readonly style: CSSStyleDeclaration };
let pending: (SharedTitle & { readonly timer: number }) | null = null;

export function endSharedOpen() {
  delete document.documentElement.dataset.sharedOpen;
}

export function rememberSharedTitle(title: Element | null) {
  if (!title || !matchMedia("(pointer: fine)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (pending) { clearTimeout(pending.timer); pending.copy.remove(); }
  const rect = title.getBoundingClientRect();
  const style = getComputedStyle(title);
  const copy = document.createElement("p");
  copy.className = "shared-title";
  copy.setAttribute("aria-hidden", "true");
  copy.textContent = title.textContent;
  Object.assign(copy.style, {
    left: `${rect.left}px`, top: `${rect.top}px`, fontSize: style.fontSize, letterSpacing: style.letterSpacing, lineHeight: style.lineHeight,
    fontWeight: style.fontWeight, textTransform: style.textTransform, color: style.color,
  });
  document.body.append(copy);
  document.documentElement.dataset.sharedOpen = "";
  // Fade to the overlay's text colour together with the overlay, so the title stays legible while it waits.
  requestAnimationFrame(() => copy.classList.add("is-on-overlay"));
  // If no page takes it (the case study failed to load), it is cleared rather than left on screen.
  const timer = window.setTimeout(() => { if (pending?.copy === copy) { copy.remove(); pending = null; endSharedOpen(); } }, 1500);
  pending = { copy, rect, style, timer };
}

/** The title copy waiting for this page, once. */
export function takeSharedTitle(): SharedTitle | null {
  if (!pending) return null;
  clearTimeout(pending.timer);
  const taken = pending;
  pending = null;
  return taken;
}
