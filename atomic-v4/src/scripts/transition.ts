/* ---------------------------------------------------------------------------
   Page transitions for a multi-page site.

   The reference runs inside a client router. This site is plain Astro pages,
   so the same idea is split across the navigation:

     leave  (this page)  band sweeps across → opens to full cover → navigate
     enter  (next page)  <head> marks html.pt-arriving so the cover is already
                         up on first paint → the label lifts → cover closes up

   Real navigations underneath mean the browser keeps doing what it's good
   at: history, back/forward, scroll restoration, anchors, prefetch.

   Guards:
   - Only same-origin, same-tab, unmodified clicks on links to another page.
     Same-page anchors, new tabs, downloads, mailto: and external links are
     left alone.
   - A second click while covering navigates at once — no queued overlays.
   - Every cover has a timeout fallback, so a stalled animation still
     navigates; every arrival has one too (in <head>), so a failed script
     can't leave the cover up.
   - bfcache: a page restored from history drops any cover it was frozen with.
   - Reduced motion: no interception at all.
--------------------------------------------------------------------------- */

import { getLenis } from "./motion";

export const PT_KEY = "atomic:pt";

const HOP = "cubic-bezier(0.9, 0, 0.1, 1)";
const OPEN = "polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)";
const CLOSED = "polygon(0% 0%, 100% 0%, 100% 0%, 0% 0%)";

const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
const root = document.documentElement;
const overlay = document.querySelector<HTMLElement>("[data-pt]");
const title = overlay?.querySelector<HTMLElement>("[data-pt-title]") ?? null;
const labels: Record<string, string> = JSON.parse(overlay?.dataset.labels ?? "{}");

let leaving: string | null = null;
/** Navigation already requested — later fallbacks must not fire it again. */
let went = false;
let running: Animation[] = [];

function band(percent: number, span: number) {
  const top = (50 - percent).toFixed(3);
  const bottom = (50 + percent).toFixed(3);
  return `polygon(0% ${top}%, ${span}% ${top}%, ${span}% ${bottom}%, 0% ${bottom}%)`;
}

function labelFor(url: URL) {
  const path = url.pathname.replace(/\/$/, "") || "/";
  return labels[path] ?? "Atomic Designz";
}

function setTitle(text: string) {
  if (!title) return [];
  title.textContent = "";
  return text.split(/\s+/).map((word) => {
    const mask = document.createElement("span");
    mask.className = "pt__mask";
    const inner = document.createElement("span");
    inner.className = "pt__word";
    inner.textContent = word;
    mask.append(inner);
    title.append(mask, " ");
    return inner;
  });
}

function stopAll() {
  running.forEach((a) => a.cancel());
  running = [];
}

function reset() {
  stopAll();
  leaving = null;
  went = false;
  root.classList.remove("pt-arriving");
  if (overlay) {
    overlay.style.visibility = "";
    overlay.style.pointerEvents = "";
    overlay.style.removeProperty("--clip");
  }
}

/* ----------------------------------------------------------------- leave -- */

function shouldHandle(event: MouseEvent, a: HTMLAnchorElement) {
  if (event.defaultPrevented || event.button !== 0) return false;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;
  if (a.target && a.target !== "_self") return false;
  if (a.hasAttribute("download") || a.dataset.noTransition !== undefined) return false;
  const url = new URL(a.href, location.href);
  if (url.origin !== location.origin) return false;
  if (!/^https?:$/.test(url.protocol)) return false;
  // Same document (with or without a hash): motion.ts scrolls it.
  if (url.pathname === location.pathname && url.search === location.search) return false;
  return true;
}

function cover(href: string, label: string) {
  if (!overlay || !title) {
    location.assign(href);
    return;
  }

  leaving = href;
  getLenis()?.stop();
  setTitle(label);

  try {
    sessionStorage.setItem(PT_KEY, JSON.stringify({ label, at: Date.now() }));
  } catch {
    /* storage blocked — the next page simply arrives without a cover */
  }

  const go = () => {
    if (went || !leaving) return;
    went = true;
    location.assign(leaving);
  };

  const h = overlay.getBoundingClientRect().height || window.innerHeight;
  const percent = (title.getBoundingClientRect().height / h) * 50;

  overlay.style.visibility = "visible";
  overlay.style.pointerEvents = "auto";

  const sweep = overlay.animate(
    [{ clipPath: band(percent, 0) }, { clipPath: band(percent, 100) }],
    { duration: 520, easing: HOP, fill: "forwards" },
  );
  running.push(sweep);

  sweep.finished
    .then(() => {
      const open = overlay.animate(
        [{ clipPath: band(percent, 100) }, { clipPath: OPEN }],
        { duration: 480, easing: HOP, fill: "forwards" },
      );
      running.push(open);
      return open.finished;
    })
    .then(go, go);

  // Belt and braces: never strand the visitor on a cover.
  window.setTimeout(go, 1400);
}

document.addEventListener("click", (event) => {
  if (reduced.matches) return;
  const a = (event.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
  if (!a || !shouldHandle(event, a)) return;

  event.preventDefault();

  // Rapid navigation: already covering, so take the newest destination now.
  if (leaving) {
    leaving = a.href;
    went = true;
    location.assign(a.href);
    return;
  }

  cover(a.href, labelFor(new URL(a.href, location.href)));
});

/* ----------------------------------------------------------------- enter -- */

function arrive() {
  if (!root.classList.contains("pt-arriving") || !overlay || !title) return;

  let label = "";
  try {
    label = JSON.parse(sessionStorage.getItem(PT_KEY) ?? "{}").label ?? "";
    sessionStorage.removeItem(PT_KEY);
  } catch {
    /* fine — lift an empty title */
  }

  const words = setTitle(label);
  overlay.style.setProperty("--clip", OPEN);

  const lift = words.map((w, i) =>
    w.animate([{ transform: "translateY(0)" }, { transform: "translateY(-120%)" }], {
      duration: 700,
      delay: (i / Math.max(words.length, 1)) * 100,
      easing: "cubic-bezier(0.165, 0.84, 0.44, 1)",
      fill: "forwards",
    }),
  );
  const close = overlay.animate([{ clipPath: OPEN }, { clipPath: CLOSED }], {
    duration: 720,
    delay: 160,
    easing: HOP,
    fill: "forwards",
  });
  running.push(...lift, close);

  const done = () => reset();
  close.finished.then(done, done);
}

// A page restored from the back/forward cache comes back exactly as it was
// frozen — which, for the page we left, is fully covered.
window.addEventListener("pageshow", (event) => {
  if (event.persisted) {
    reset();
    getLenis()?.start();
  }
});

if (reduced.matches) {
  reset();
} else {
  arrive();
}
