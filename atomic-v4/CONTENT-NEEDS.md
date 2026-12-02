# Content needs

Private working list for the positioning/portfolio update. Not shipped: this file
sits outside `public/` and nothing imports it. Per-project items also live in
`contentNeeds` in `src/data/projects.ts` (never rendered).

## Assets

- Done: founder portrait (from Geet's Webflow profile, `public/img/founder/geet.webp`)
  and the Webflow badge, linked to https://webflow.com/@geet-parmar001 in hero and footer.
- **Testimonial portraits**, approved by each person. Add `portrait` to the entry in
  `src/data/testimonials.ts`. Future quotes: append an entry with `order`.
- **Motion and brand-generator examples** from client work. The creative-tools row
  currently shows a labelled studio experiment built from Atomic's shapes.
  Chitra-Vichitra: the folder on file holds site mockups with placeholder
  testimonials, not brand-tool output, so it was not used.

## Facts to confirm

- **Athina.ai** was removed from the public portfolio on 2026-12-02 (card, logo,
  case study, showreel footage, share card). `/projects/athina` redirects to `/projects`.
  Do not reintroduce it or the funding claim.
- **Keda Konektá:** Azure scope (the live form shows Make → monday.com only), design
  credit, launch year.
- **SVP India:** content/CMS migration scope and counts, launch year.
- **Surreal:** Atomic's exact role, any studio collaborator, brief, decisions.
- **Juana de Arco:** Atomic's role, any studio collaborator, more visuals.
- **GROW+:** confirm Last Bench is happy to be credited, and the exact credit line.
  The page says "Designed by Last Bench, built by Atomic".
- **Project years** for Creo (2025) are carried over from the
  previous site.
- **Creo:** "Curaçao" location and "rebrand designed in-house" were flagged
  unverified in CASE-STUDY-SYSTEM.md and are not used.

## Publication status

- **RevenueBase:** `status: "draft"`. Needs client approval and approved visuals
  before it can appear, even as work in progress.
- **SVP India:** published 2026-12-02 (Geet confirmed it is live and cleared to feature).
- Drafts render only under `npm run dev`, noindexed and flagged. They are excluded
  from the production build, the projects index and `sitemap.xml`.

## Commercial copy assumption

FAQ and CTA copy say typical website projects run **4–8 weeks** and **USD 2,000–7,000**.
The latest dictated note said "28 weeks"; this was read as reaffirming 4–8 weeks.
Confirm.

## Copy to approve

- **Founder mission paragraph** (`src/components/Founder.astro`), written from the
  brief, not from a statement of Geet's: "One showed me the care an interface needs
  at scale. The other showed me how fast a small team has to move." and the
  "space between the two" mission lines. Edit freely; nothing else depends on it.
- **Hero headline** changed from the brief's "Ambitious websites. Thoughtfully built."
  to "Make your website as good as your work." (client-centric; studios are addressed
  in the subhead). The original failed the "could a competitor paste this?" test. Revert in `Hero.astro` if preferred.
- **Primary CTAs** now read "Book a call" and open cal.com directly (nav, hero, menu,
  contact card, CTA band). The contact section and teardown offer are unchanged.
