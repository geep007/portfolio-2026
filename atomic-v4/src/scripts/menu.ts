/* ---------------------------------------------------------------------------
   Menu overlay.

   The animation is all CSS, keyed on [data-open]. This file owns state and
   accessibility: the toggle's label and aria-expanded, `inert` on the closed
   panel, focus in on open and back to the toggle on close, a focus loop
   while open, Escape and scrim dismissal, and scroll lock (Lenis stopped,
   page overflow hidden, scrollbar width compensated so nothing shifts).
--------------------------------------------------------------------------- */

import { getLenis } from "./motion";

const root = document.documentElement;
const toggle = document.querySelector<HTMLButtonElement>("[data-menu-toggle]");
const panel = document.querySelector<HTMLElement>("[data-menu]");
const scrim = document.querySelector<HTMLElement>("[data-menu-scrim]");

let open = false;

const focusables = () =>
  [toggle, ...Array.from(panel?.querySelectorAll<HTMLElement>("a[href], button") ?? [])].filter(
    (el): el is HTMLElement => !!el,
  );

function lockScroll(lock: boolean) {
  const lenis = getLenis();
  if (lock) {
    const bar = window.innerWidth - root.clientWidth;
    root.style.setProperty("--scrollbar", `${bar}px`);
    root.style.overflow = "hidden";
    root.style.paddingRight = bar ? `${bar}px` : "";
    lenis?.stop();
  } else {
    root.style.overflow = "";
    root.style.paddingRight = "";
    lenis?.start();
  }
}

function setOpen(next: boolean, { restoreFocus = true } = {}) {
  if (!toggle || !panel || next === open) return;
  open = next;

  panel.dataset.open = String(next);
  root.classList.toggle("menu-open", next);
  toggle.setAttribute("aria-expanded", String(next));
  toggle.setAttribute("aria-label", next ? "Close menu" : "Open menu");
  lockScroll(next);

  if (next) {
    panel.inert = false;
    // The first link, not the panel: arrow keys and Tab both start here.
    panel.querySelector<HTMLElement>("[data-menu-link]")?.focus({ preventScroll: true });
  } else {
    panel.inert = true;
    if (restoreFocus) toggle.focus({ preventScroll: true });
  }
}

function onKeydown(event: KeyboardEvent) {
  if (!open) return;

  if (event.key === "Escape") {
    event.preventDefault();
    setOpen(false);
    return;
  }

  // Keep Tab inside the toggle + panel while the overlay is up.
  if (event.key === "Tab") {
    const list = focusables();
    const first = list[0];
    const last = list[list.length - 1];
    const active = document.activeElement as HTMLElement | null;
    if (event.shiftKey && active === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    } else if (!active || !list.includes(active)) {
      event.preventDefault();
      first.focus();
    }
  }
}

if (toggle && panel) {
  toggle.addEventListener("click", () => setOpen(!open));
  scrim?.addEventListener("click", () => setOpen(false));
  document.addEventListener("keydown", onKeydown);

  // Any link closes the menu. Same-page anchors then scroll (motion.ts);
  // links to other pages hand over to the page transition. Focus isn't sent
  // back to the toggle — it should follow the link.
  // Capture phase, so the scroll lock is released before motion.ts handles
  // the same click as an anchor.
  panel.querySelectorAll<HTMLAnchorElement>("a[href]").forEach((a) =>
    a.addEventListener("click", () => setOpen(false, { restoreFocus: false }), { capture: true }),
  );

  // Leaving the page (or entering it from the back/forward cache) must never
  // keep a stuck overlay or a locked scroll.
  window.addEventListener("pagehide", () => setOpen(false, { restoreFocus: false }));
  window.addEventListener("pageshow", () => setOpen(false, { restoreFocus: false }));

  // Crossing into the desktop layout with the menu open is fine — it's the
  // same component at every width — so there's no resize handling to do.
}
