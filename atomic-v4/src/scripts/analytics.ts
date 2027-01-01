/* ---------------------------------------------------------------------------
   Google Analytics 4 and Microsoft Clarity, plus the outreach funnel.

   Outreach links carry a neutral code per prospect in utm_content:
     ?utm_source=outreach&utm_medium=email&utm_campaign=…&utm_content=p001
   The code follows the visitor for the tab's lifetime: it is sent as
   `prospect` with every GA4 event, set as a `prospect` tag in Clarity, and
   passed on to cal.com so a booking can be matched too. Codes only: Google
   does not allow names or email addresses in analytics data.

   Pages for one company (/for/…) take the code as ?p=an1; IdeaPage.astro turns
   it into the tags above.

   Funnel events: page_view (automatic) → case_study_view → live_site_click →
   teardown_click / book_call_click. email_click covers the plain address.
   book_call_click is a click through to cal.com, not a confirmed booking.

   Consent: visitors whose clock is set to Europe are asked first, and nothing
   loads until they accept. Everyone else is measured straight away. Google's
   region defaults and Clarity's own rule cover Europeans the clock misses.
--------------------------------------------------------------------------- */

import { analytics, contact } from "../data/site";

type Answer = "granted" | "denied";
type Params = Record<string, string>;

declare global {
  interface Window {
    dataLayer?: unknown[];
    clarity?: ((...args: unknown[]) => void) & { q?: unknown[] };
  }
}

const CONSENT_KEY = "atomic:consent";
const CAMPAIGN_KEY = "atomic:campaign";
const UTM = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"];
const CODE = /^[a-z]{1,4}\d{1,6}$/;

/** EEA, UK and Switzerland, where consent is needed first. */
const CONSENT_REGIONS =
  "AT BE BG HR CY CZ DK EE FI FR DE GR HU IS IE IT LV LI LT LU MT NL NO PL PT RO SK SI ES SE GB CH".split(" ");

const enabled = location.hostname === analytics.host && Boolean(analytics.ga4 || analytics.clarity);

function read(store: Storage, key: string) {
  try {
    return store.getItem(key);
  } catch {
    return null;
  }
}

function write(store: Storage, key: string, value: string) {
  try {
    store.setItem(key, value);
  } catch {
    /* storage blocked: the answer or campaign just isn't remembered */
  }
}

function inEurope() {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? "";
  return /^(Europe\/|Atlantic\/(Azores|Canary|Faroe|Madeira|Reykjavik)|Asia\/(Nicosia|Famagusta))/.test(zone);
}

/* -------------------------------------------------------------- campaign -- */

/** The tagged link this visit came from: this URL's, else the one that opened the tab. */
function campaign(): Params {
  const query = new URLSearchParams(location.search);
  if (query.has("utm_source")) {
    const found: Params = {};
    for (const key of UTM) {
      const value = query.get(key);
      if (value) found[key] = value;
    }
    write(sessionStorage, CAMPAIGN_KEY, JSON.stringify(found));
    return found;
  }
  try {
    return JSON.parse(read(sessionStorage, CAMPAIGN_KEY) ?? "{}");
  } catch {
    return {};
  }
}

/* ----------------------------------------------------------------- tools -- */

function gtag(..._args: unknown[]) {
  // gtag.js reads the `arguments` object itself; a plain array is ignored.
  window.dataLayer!.push(arguments);
}

function load(src: string) {
  const script = document.createElement("script");
  script.async = true;
  script.src = src;
  document.head.append(script);
}

function startGoogle(id: string, prospect: string | undefined, accepted: boolean) {
  window.dataLayer = window.dataLayer ?? [];
  const ads = { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" };
  gtag("consent", "default", { ...ads, analytics_storage: "granted" });
  gtag("consent", "default", { ...ads, analytics_storage: "denied", region: CONSENT_REGIONS });
  if (accepted) gtag("consent", "update", { analytics_storage: "granted" });
  gtag("js", new Date());
  if (prospect) gtag("set", { prospect });
  gtag("config", id);
  load(`https://www.googletagmanager.com/gtag/js?id=${id}`);
}

function startClarity(id: string, prospect: string | undefined, accepted: boolean) {
  const queue: NonNullable<Window["clarity"]> = function () {
    (queue.q = queue.q ?? []).push(arguments);
  };
  window.clarity = window.clarity ?? queue;
  if (accepted) {
    window.clarity("consentv2", { ad_Storage: "denied", analytics_Storage: "granted" });
  }
  if (prospect) window.clarity("set", "prospect", prospect);
  load(`https://www.clarity.ms/tag/${id}`);
}

/* ---------------------------------------------------------------- events -- */

function track(name: string, params: Params = {}) {
  if (analytics.ga4) gtag("event", name, params);
  if (analytics.clarity) window.clarity?.("event", name);
}

function eventFor(a: HTMLAnchorElement): [string, Params] | null {
  if (a.href.startsWith(contact.calendar)) return ["book_call_click", {}];
  if (a.href.startsWith(contact.teardown)) return ["teardown_click", {}];
  if (a.protocol === "mailto:") return ["email_click", {}];
  if (a.matches(".cs__live, .feat__live, .pcard__live")) return ["live_site_click", { site: a.hostname }];
  return null;
}

let started = false;

function start(accepted: boolean) {
  if (started) return;
  started = true;

  const from = campaign();
  const code = from.utm_content ?? "";
  const prospect = CODE.test(code) ? code : undefined;

  if (analytics.ga4) startGoogle(analytics.ga4, prospect, accepted);
  if (analytics.clarity) startClarity(analytics.clarity, prospect, accepted);

  const study = location.pathname.match(/^\/projects\/([^/]+)\/?$/);
  if (study) track("case_study_view", { case_study: study[1] });

  // Pages made for one company. They report what was done on them through
  // `atomic:event`, and nothing is kept from before the visitor agreed.
  const idea = location.pathname.match(/^\/for\/([^/]+)\/?$/);
  if (idea) {
    track("idea_view", { idea: idea[1] });
    window.addEventListener("atomic:event", (event) => {
      const { name, params } = (event as CustomEvent<{ name: string; params?: Params }>).detail;
      track(name, { idea: idea[1], ...params });
    });
  }

  // cal.com stores UTM values with the booking.
  for (const a of document.querySelectorAll<HTMLAnchorElement>(`a[href^="${contact.calendar}"]`)) {
    const url = new URL(a.href);
    for (const [key, value] of Object.entries(from)) url.searchParams.set(key, value);
    a.href = url.href;
  }

  // Capture phase, so the page transition cancelling the click doesn't hide it.
  const onClick = (event: MouseEvent) => {
    if (event.type === "auxclick" && event.button !== 1) return;
    const a = (event.target as Element | null)?.closest?.<HTMLAnchorElement>("a[href]");
    const hit = a && eventFor(a);
    if (hit) track(...hit);
  };
  document.addEventListener("click", onClick, true);
  document.addEventListener("auxclick", onClick, true);
}

/* --------------------------------------------------------------- consent -- */

function forget() {
  try {
    sessionStorage.removeItem(CAMPAIGN_KEY);
  } catch {
    /* nothing stored */
  }
  const domain = location.hostname.replace(/^www\./, "");
  for (const pair of document.cookie.split("; ")) {
    const name = pair.split("=")[0];
    if (!/^(_ga|_clck|_clsk)/.test(name)) continue;
    document.cookie = `${name}=; max-age=0; path=/`;
    document.cookie = `${name}=; max-age=0; path=/; domain=.${domain}`;
  }
}

function askFirst() {
  const banner = document.querySelector<HTMLElement>("[data-consent]");
  const reopen = document.querySelector<HTMLElement>("[data-consent-open]");
  if (!banner) return;

  const answer = read(localStorage, CONSENT_KEY) as Answer | null;
  if (answer === "granted") start(true);
  if (!answer) banner.hidden = false;

  if (reopen) {
    reopen.hidden = false;
    reopen.addEventListener("click", () => {
      banner.hidden = false;
      banner.querySelector<HTMLElement>("button")?.focus();
    });
  }

  banner.addEventListener("click", (event) => {
    const button = (event.target as Element).closest<HTMLElement>("[data-consent-answer]");
    if (!button) return;
    const next = button.dataset.consentAnswer as Answer;
    write(localStorage, CONSENT_KEY, next);
    banner.hidden = true;
    if (next === "granted") {
      start(true);
    } else if (started) {
      // Running scripts can't be unloaded, so clear up and start clean.
      forget();
      location.reload();
    }
  });
}

if (enabled) {
  if (inEurope()) askFirst();
  else start(false);
}
