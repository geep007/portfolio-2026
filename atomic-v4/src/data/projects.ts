// One typed source for every project. Cards, the projects index, case-study
// pages and the sitemap all read from here, so they can't drift apart.
//
// Rules this file keeps:
// - Only facts on record. A field we can't verify is left out, and the
//   template drops the row or section rather than guessing.
// - Design credit goes to whoever designed it. Development-only work says so.
// - `status: "draft"` never reaches a production route, the sitemap or the
//   index. Drafts render in `astro dev` only, flagged and noindexed.
// - `contentNeeds` is private: it is never rendered. It's the to-do list for
//   finishing each case study.

export type Media = {
  kind: "image" | "video";
  src: string;
  /** Video only. */
  poster?: string;
  width: number;
  height: number;
  alt: string;
  caption?: string;
};

export type Decision = {
  title: string;
  body: string;
};

export type Project = {
  slug: string;
  name: string;
  status: "published" | "draft";
  /** Published as work in progress: no results, no launch claims. */
  inProgress?: boolean;
  featured?: boolean;
  order: number;

  /** Card line: the problem or purpose, one sentence. */
  purpose: string;
  /** Case-study standfirst, one sentence. */
  overview: string;

  client?: string;
  sector?: string;
  year?: string;
  /** How the work came in. */
  engagement?: "studio" | "direct";
  /** Who else was on the project and what they owned. */
  collaborator?: string;
  /** Atomic's part, only where it is on record. */
  role?: string;
  /** One-line credit for cards: who designed, who developed. Only where on record. */
  credit?: string;
  /** What Atomic delivered. Shown on cards and in the metadata. */
  services?: string[];
  /** The site's technology, when Atomic's exact role isn't on record. */
  builtWith?: string[];

  liveUrl?: string;
  domain?: string;

  card?: { src: string; width: number; height: number };
  /** Optional only for drafts that have no approved visuals yet. */
  hero?: Media;

  brief?: string[];
  /** Whose decisions the list records. Always set alongside `decisions`. */
  decisionsBy?: string;
  decisions?: Decision[];
  delivered?: string[];
  gallery?: Media[];
  /** Evidence-backed results, or a factual summary of what shipped. */
  outcome?: string;
  credits?: { label: string; value: string }[];

  contentNeeds?: string[];
};

const shot = (src: string, alt: string, caption?: string, width = 1512, height = 982): Media => ({
  kind: "image",
  src,
  width,
  height,
  alt,
  caption,
});

const clip = (base: string, alt: string, caption?: string): Media => ({
  kind: "video",
  src: `${base}.mp4`,
  poster: `${base}.jpg`,
  width: 1280,
  height: 832,
  alt,
  caption,
});

export const projects: Project[] = [
  {
    slug: "athina",
    name: "Athina.ai",
    status: "published",
    featured: true,
    order: 1,
    purpose:
      "A deeply technical AI product, made easy to follow on a first visit.",
    overview:
      "A marketing site for Athina.ai, a YC W23 AI development platform, built from the in-house team's brand and interface designs in under seven days.",
    client: "Athina.ai",
    sector: "AI development platform",
    year: "2025",
    engagement: "direct",
    collaborator: "Athina's in-house design team (brand and UI)",
    role: "Website development and motion",
    credit: "Design by Athina's team · Development by Atomic",
    services: ["Webflow development", "GSAP animation", "p5.js custom visuals", "CMS integration"],
    liveUrl: "https://www.athina.ai/",
    domain: "athina.ai",
    card: { src: "/img/work-athina.jpg", width: 1800, height: 999 },
    hero: clip("/work/athina/hero", "Athina.ai homepage hero with animated spheres"),
    brief: [
      "Athina's team had the brand and the interface designs ready. They needed the marketing site live in under seven days, ahead of a major investor pitch.",
      "Athina helps teams build, test and monitor AI features together. The site had to make that workflow easy to follow for people seeing it for the first time.",
    ],
    decisionsBy: "Design by Athina's team. The implementation decisions below were Atomic's.",
    decisions: [
      {
        title: "Live visuals, not exported ones",
        body: "The generative patterns run as live p5.js sketches instead of flattened video. They were prototyped in the p5.js editor first, then wired into the page.",
      },
      {
        title: "Components the team can reuse",
        body: "Sections were set up as reusable Webflow components, so Athina's team could put pages together during the build and keep going after it.",
      },
      {
        title: "A short, async feedback loop",
        body: "With a seven-day window, feedback ran asynchronously inside Athina's working Figma file instead of in meetings.",
      },
    ],
    delivered: [
      "Marketing site built in Webflow",
      "GSAP motion across the product sections",
      "Generative p5.js visuals",
      "CMS integration",
    ],
    gallery: [
      clip("/work/athina/panels", "Athina product panels animating into place", "Product panels, animated with GSAP."),
      shot("/work/athina/observability.webp", "Athina monitoring section with charts", "Monitoring section."),
      shot("/work/athina/data-rules.webp", "Athina data privacy section with coloured cards", "Data and security cards."),
      shot("/work/athina/collaborate.webp", "Athina collaboration section for data scientists", "Role-based product sections."),
    ],
    outcome:
      "The site launched inside the seven-day window, ahead of the pitch. Athina's team now publishes new pages without waiting on a developer.",
    contentNeeds: [
      "Approved wording and source for the $3M seed round (co-founder's LinkedIn announcement is on file). Do not imply the site caused it.",
      "Athina testimonial, if one can be requested.",
      "Confirm project year (site lists 2025).",
    ],
  },
  {
    slug: "surreal",
    name: "Surreal",
    status: "published",
    featured: true,
    order: 2,
    purpose:
      "A website as theatrical as the spaces Surreal builds.",
    overview:
      "A website for Surreal, a company that designs and builds immersive physical spaces, with a scroll-led hero, a project carousel and a WebGL globe of the countries it works in.",
    client: "Surreal Global",
    sector: "Experiential design and production",
    year: "2025",
    builtWith: ["Webflow", "GSAP", "WebGL"],
    liveUrl: "https://letsgetsurreal.com/",
    domain: "letsgetsurreal.com",
    card: { src: "/img/work-surreal.jpg", width: 1800, height: 999 },
    hero: clip("/work/surreal/hero", "Surreal homepage hero revealing on scroll"),
    delivered: [
      "Scroll-led hero reveal",
      "Project carousel",
      "Facility film section",
      "WebGL globe for their locations",
    ],
    gallery: [
      clip("/work/surreal/globe", "Wireframe globe turning to show Surreal's locations", "The WebGL globe."),
      shot("/work/surreal/carousel.webp", "Surreal project carousel", "Project carousel.", 1600, 1046),
      shot("/work/surreal/facility.webp", "Surreal facility section over a dark photograph", "Facility section.", 1600, 1040),
      shot("/work/surreal/services.webp", "Surreal services index beside a festive installation photo", "Services index.", 1600, 1040),
    ],
    outcome: "Live at letsgetsurreal.com since 2025, built in Webflow with GSAP and WebGL.",
    contentNeeds: [
      "Atomic's exact role (development only, or design too?).",
      "Studio collaborator, if the work came through a partner.",
      "The brief and constraints, and any key decisions to credit.",
      "Testimonial, if available.",
    ],
  },
  {
    slug: "grow",
    name: "GROW+",
    status: "published",
    featured: true,
    order: 3,
    purpose:
      "Years of programmes, partners and data, in one site people can follow.",
    overview:
      "A Webflow site for GROW+, an EdelGive Foundation initiative, designed by Last Bench and built by Atomic.",
    client: "EdelGive Foundation",
    sector: "Philanthropy and climate resilience",
    year: "2026",
    engagement: "studio",
    collaborator: "Last Bench (design)",
    role: "Webflow development",
    credit: "Design by Last Bench · Development by Atomic",
    services: ["Webflow development", "CMS architecture"],
    liveUrl: "https://edelgive-growfund.org/",
    domain: "edelgive-growfund.org",
    card: { src: "/img/work-grow.jpg", width: 1800, height: 999 },
    hero: clip("/work/grow/hero", "GROW+ homepage hero with growth rings"),
    brief: [
      "Last Bench designed the site. Atomic joined as the development partner to build it in Webflow and structure the CMS behind it.",
    ],
    delivered: ["Webflow build of Last Bench's design", "CMS architecture"],
    gallery: [
      shot("/work/grow/story.webp", "GROW+ story section", "Story section."),
      shot("/work/grow/how-it-works.webp", "GROW+ diagram explaining how the initiative works", "How it works."),
      shot("/work/grow/mission.webp", "GROW+ mission section on teal", "Mission section."),
      shot("/work/grow/partners.webp", "GROW+ partner organisations", "Partners."),
    ],
    outcome: "Live at edelgive-growfund.org since 2026, built in Webflow from Last Bench's design.",
    credits: [
      { label: "Design", value: "Last Bench" },
      { label: "Development", value: "Atomic Designz" },
    ],
    contentNeeds: [
      "Confirm Last Bench is happy to be named, and the exact studio name and credit line.",
      "Brief, constraints and build decisions worth crediting.",
      "Testimonial from Last Bench, if available.",
    ],
  },
  {
    slug: "creo",
    name: "Creo Agency",
    status: "published",
    order: 4,
    purpose: "Motion specced frame by frame in FigJam, shipped without cutting a beat.",
    overview:
      "A Webflow site for Creo Agency, a branding and digital studio that designed its new site in-house and brought Atomic in to build it.",
    client: "Creo Agency",
    sector: "Branding and digital studio",
    year: "2025",
    engagement: "studio",
    collaborator: "Creo's in-house design team",
    role: "Webflow development and motion",
    credit: "Design by Creo · Development by Atomic",
    services: [
      "Webflow development",
      "GSAP animation",
      "Advanced CMS and filtering",
      "Dropbox video integration",
    ],
    liveUrl: "https://www.creo-agency.com/",
    domain: "creo-agency.com",
    card: { src: "/img/work-creo.jpg", width: 1800, height: 999 },
    hero: clip("/work/creo/hero", "Creo Agency homepage type animation"),
    brief: [
      "Creo had its new brand and site designs in place. It needed a development partner to bring them online with the motion intact and a CMS the team could run.",
    ],
    decisionsBy: "Design and motion direction by Creo. The implementation decisions below were Atomic's.",
    decisions: [
      {
        title: "One timeline for the motion",
        body: "Creo specced the motion frame by frame in FigJam, with real timings. Webflow's native interactions couldn't sequence it, so it was rebuilt as one GSAP timeline, with a separate preloader timeline that hands off when it finishes.",
      },
      {
        title: "A CMS built for a portfolio",
        body: "Projects run on an advanced CMS setup with filtering, and video comes in through a Dropbox integration.",
      },
    ],
    delivered: ["Webflow build", "GSAP motion and logo preloader", "CMS with filtering", "Dropbox video integration"],
    gallery: [
      shot("/work/creo/statement.webp", "Creo brand statement section", "Brand statement."),
      shot("/work/creo/services.webp", "Creo services list on dark green", "Services."),
      shot("/work/creo/portfolio.webp", "Creo portfolio carousel", "Portfolio carousel."),
      shot("/work/creo/about.webp", "Creo about section", "About section."),
    ],
    outcome:
      "Creo's team runs the CMS on its own, and the collaboration has continued on later work.",
    contentNeeds: ["Confirm launch year (site lists 2025)."],
  },
  {
    slug: "juana-de-arco",
    name: "Juana de Arco",
    status: "published",
    order: 5,
    purpose:
      "A colourful Buenos Aires label given a storefront that keeps its handmade character.",
    overview:
      "An ecommerce site for Juana de Arco, a colourful Buenos Aires clothing label, designed and built by Atomic.",
    client: "Juana de Arco",
    sector: "Fashion and ecommerce",
    year: "2026",
    role: "Website design and development",
    credit: "Design and development by Atomic",
    services: ["Website design", "Webflow development", "CMS", "Ecommerce"],
    liveUrl: "https://www.juanadearcousa.com/",
    domain: "juanadearcousa.com",
    card: { src: "/img/work-juana.jpg", width: 1800, height: 1000 },
    hero: shot("/img/work-juana.jpg", "Juana de Arco storefront homepage", undefined, 1800, 1000),
    outcome: "Live at juanadearcousa.com, selling on Webflow Ecommerce.",
    contentNeeds: [
      "Any collaborator credit (Atomic designed and built it).",
      "Brief, decisions and more visuals.",
    ],
  },
  {
    slug: "revenuebase",
    name: "RevenueBase",
    status: "draft",
    inProgress: true,
    order: 6,
    purpose: "Direct SaaS engagement: website design, development and motion.",
    overview: "Work in progress. Not for publication until RevenueBase approves.",
    engagement: "direct",
    contentNeeds: [
      "Client approval to show the work publicly, and in what state.",
      "Approved visuals and description. No launch or results claims until it ships.",
    ],
  },
  {
    slug: "svp",
    name: "SVP India",
    status: "draft",
    order: 7,
    purpose: "Not live yet.",
    overview: "Unpublished. No public link until the site launches.",
    contentNeeds: [
      "Launch date and approval to publish.",
      "Studio collaborator credit and Atomic's role.",
    ],
  },
];

/** Drafts only exist in dev, so a draft can be reviewed without shipping. */
const visible = (p: Project) => p.status === "published" || import.meta.env.DEV;

export const publishedProjects = projects
  .filter((p) => p.status === "published")
  .sort((a, b) => a.order - b.order);

export const listedProjects = projects.filter(visible).sort((a, b) => a.order - b.order);

export const featuredProjects = publishedProjects.filter((p) => p.featured);

/** The project after this one, wrapping, among published projects. */
export const nextProject = (slug: string) => {
  const list = publishedProjects;
  const i = list.findIndex((p) => p.slug === slug);
  return list[(i + 1) % list.length];
};
