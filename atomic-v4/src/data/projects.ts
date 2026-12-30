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

export type JourneyStep = {
  label: string;
  title: string;
  body: string;
  /** Marks a step that happens outside the website. */
  offsite?: boolean;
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
  /** A step-by-step account of how people use the site, for projects where
   * the journey is the work. Rendered before the decisions. */
  journey?: { heading: string; intro?: string; steps: JourneyStep[] };
  delivered?: string[];
  gallery?: Media[];
  /** Two gallery pictures to show beside the lead one on the homepage. */
  home?: [number, number];
  /** Shape of the lead picture on the homepage, when its bottom edge needs trimming. */
  homeAspect?: string;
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
    slug: "keda-konekta",
    name: "Keda Konektá",
    status: "published",
    featured: true,
    order: 4,
    homeAspect: "2016/1020",
    home: [0, 1],
    purpose:
      "A Papiamentu application that helps households in Curaçao get water and electricity reconnected.",
    overview:
      "A Webflow site for Keda Konektá, a Government of Curaçao programme that helps households reconnect to water and electricity and stay connected. At its centre is a three-step application in Papiamentu.",
    client: "Ministry of Social Development, Labour and Welfare (SOAW), Government of Curaçao",
    sector: "Public service",
    collaborator: "Aqualectra, the programme partner",
    role: "Webflow development, application form and monday.com integration",
    credit: "Development by Atomic",
    services: ["Webflow development", "Multi-step application form", "monday.com integration through Make"],
    liveUrl: "https://kedakonekta.cw/",
    domain: "kedakonekta.cw",
    card: { src: "/img/work-keda-konekta.jpg", width: 1800, height: 1000 },
    hero: shot("/work/keda-konekta/hero.webp", "Keda Konektá homepage: 'E lus ku ta keda. E awa ku ta keda.' over a glowing light bulb", undefined, 2016, 1120),
    brief: [
      "Keda Konektá is an initiative of the Government of Curaçao's Ministry of Social Development, Labour and Welfare (SOAW), with Aqualectra, the island's water and electricity company. It helps households that are disconnected, or behind on their bills, reconnect and then stay connected, with smart prepaid meters, guidance and prevention.",
      "The site is in Papiamentu. It explains the programme, tells a household whether it is likely to qualify, and takes those who do through a full application. The application then goes to the programme team, who make the decision.",
    ],
    journey: {
      heading: "The application journey",
      intro:
        "The pre-check on the website is not the decision. It tells a household whether applying is worth their time. SOAW and Aqualectra then review every application.",
      steps: [
        {
          label: "Explain",
          title: "Learn about the programme",
          body: "The homepage and the 'Kon pa aplika' page set out what the programme covers, the three conditions for taking part, and the four stages from application to reconnection.",
        },
        {
          label: "Stap 1 · Pre-evaluashon",
          title: "Check eligibility first",
          body: "Three questions: does the household have an active residential contract with Aqualectra, what is its gross monthly income, and what is its current Aqualectra balance. Help beside the questions explains terms such as gross income. The result appears before anyone enters personal details, and applicants confirm they understand it is only the first part of the assessment, and not an approval.",
        },
        {
          label: "Stap 2 · Datonan personal",
          title: "Personal details and ID",
          body: "Name and Sédula number exactly as they appear on the ID card, Aqualectra account number, mobile number, email, and a copy of a valid ID. The income from the pre-check carries over.",
        },
        {
          label: "Stap 3 · Informashon adishonal",
          title: "A few yes-or-no questions",
          body: "Is someone filling the form in for another person? Is the home rented? Each one is answered with a Si or No button, followed by a final consent.",
        },
        {
          label: "After the form",
          title: "Review by SOAW and Aqualectra",
          body: "The programme team checks each application against the conditions. Eligible households are invited to an appointment to hand in documents and sign a contract, and then get a reconnection date.",
          offsite: true,
        },
      ],
    },
    decisionsBy: "The build decisions below were Atomic's.",
    decisions: [
      {
        title: "ID copies never stay in Webflow",
        body: "The ID upload goes through a Make scenario straight to the programme team's monday.com board, so a copy of someone's ID is never stored in the website.",
      },
      {
        title: "One reference per application",
        body: "Each application gets its own KON- reference number just before the ID upload, and keeps it if the person retries. Make uses it to attach the upload to the right monday.com item and to block duplicate submissions.",
      },
      {
        title: "Fewer ways to get it wrong",
        body: "Questions that only have two answers use Si and No buttons instead of dropdowns, and the income entered in the pre-check carries into the application, so nobody types it twice.",
      },
    ],
    delivered: [
      "Webflow build",
      "Eligibility pre-check",
      "Three-step application form",
      "ID upload and reference numbers through Make",
      "Submissions into monday.com",
    ],
    gallery: [
      shot("/work/keda-konekta/precheck.webp", "Empty first step of the application: 'Ami ta bin na remarke?' with three questions and a help panel", "Step 1, the pre-check, with help beside the questions."),
      shot("/work/keda-konekta/stages.webp", "Four numbered stages: Apliká, Evaluashon, Sita i kontrato, Keda konektá", "The four stages, from applying to reconnection."),
      shot("/work/keda-konekta/conditions.webp", "Three cards listing who qualifies for Keda Konektá", "Who qualifies, in three conditions."),
      shot("/work/keda-konekta/apply.webp", "The 'Apliká awor' page header", "The application page."),
    ],
    outcome:
      "Live at kedakonekta.cw. Each application arrives in the programme team's monday.com board with its reference number and ID copy attached.",
    credits: [
      { label: "Client", value: "Ministry of Social Development, Labour and Welfare (SOAW), Government of Curaçao" },
      { label: "Programme partner", value: "Aqualectra" },
      { label: "Development", value: "Atomic Designz" },
    ],
    contentNeeds: [
      "Azure: Geet named an Azure connection on 2026-12-02. The live form shows only Make and monday.com, so Azure is left out until the exact scope is confirmed.",
      "Design credit, and any delivery collaborators, if they can be named.",
      "Launch year.",
      "Approval from SOAW to feature the work, if the contract requires it.",
    ],
  },
  {
    slug: "svp-india",
    name: "SVP India",
    status: "published",
    order: 6,
    purpose:
      "Eight city chapters, the partners in them and the nonprofits they back, in one site.",
    overview:
      "A Webflow site for SVP India, a collaborative philanthropy network with eight city chapters. Designed by LastBench Studio and developed by Atomic.",
    client: "Social Venture Partners India",
    sector: "Collaborative philanthropy",
    collaborator: "LastBench Studio (design)",
    role: "Webflow development",
    credit: "Design by LastBench Studio · Development by Atomic",
    services: ["Webflow development", "CMS build", "Filterable directories"],
    liveUrl: "https://www.svpindia.org/",
    domain: "svpindia.org",
    card: { src: "/img/work-svp-india.jpg", width: 1800, height: 1000 },
    hero: shot("/work/svp-india/hero.webp", "SVP India homepage: 'Turning good intent into engaged giving' over a photo of the partner community", undefined, 2016, 1120),
    brief: [
      "SVP India is a community for people who want to give more than money. Its partners contribute time, skills and funding to carefully selected nonprofits, and stay with them over years, not one grant cycle.",
      "The network runs through eight city chapters: Ahmedabad, Bengaluru, Chennai, Delhi NCR, Hyderabad, Kolkata, Mumbai and Pune. The site had to make those relationships visible: who the partners are, which nonprofits they back, and where each chapter works.",
    ],
    journey: {
      heading: "What visitors can explore",
      steps: [
        {
          label: "Partner stories",
          title: "What partners actually do",
          body: "The homepage leads with named partners and the work they did with a nonprofit, such as building a fundraising model or strengthening a finance system.",
        },
        {
          label: "Chapters",
          title: "A map of eight cities",
          body: "The chapter map links to each city's page. Each page shows that chapter's own count of current partners and the nonprofits it supports.",
        },
        {
          label: "Nonprofits",
          title: "A directory you can filter",
          body: "Every nonprofit SVP India supports, with search, filters for domain and chapter, and A to Z navigation.",
        },
        {
          label: "Community",
          title: "The people behind it",
          body: "Board, advisory council, partners and leadership team, searchable and filterable by city.",
        },
      ],
    },
    delivered: [
      "Webflow build of LastBench Studio's design",
      "CMS-driven partner, chapter and nonprofit pages",
      "Chapter map",
      "Filterable nonprofit and community directories",
    ],
    gallery: [
      shot("/work/svp-india/chapters.webp", "Map of India with links to SVP India's eight chapters and Mumbai's partner and nonprofit counts", "The chapter map. Each city shows its own counts."),
      shot("/work/svp-india/nonprofits.webp", "Grid of nonprofit logos in SVP India's directory", "The nonprofit directory."),
      shot("/work/svp-india/partners.webp", "Partner stories on the SVP India homepage", "Partner stories on the homepage."),
      shot("/work/svp-india/mumbai.webp", "Mumbai chapter page with 225 current partners and 29 nonprofits", "A chapter page: Mumbai."),
    ],
    outcome:
      "Live at svpindia.org. By SVP India's own figures, the network has more than 1,200 partners, has supported over 220 nonprofits, and its partners have volunteered over 125,000 hours.",
    credits: [
      { label: "Client", value: "Social Venture Partners India" },
      { label: "Design", value: "LastBench Studio" },
      { label: "Development", value: "Atomic Designz" },
    ],
    contentNeeds: [
      "CMS or content migration scope (partner profiles, chapters, nonprofit records) and any counts. Not described publicly until confirmed.",
      "Launch year.",
      "Testimonial from SVP India or LastBench Studio, if available.",
    ],
  },
  {
    slug: "surreal",
    name: "Surreal",
    status: "published",
    featured: true,
    order: 1,
    home: [1, 3],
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
    order: 7,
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
    order: 5,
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
    featured: true,
    order: 2,
    homeAspect: "1800/915",
    home: [0, 1],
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
    gallery: [
      shot("/work/juana/shop.webp", "Juana de Arco women's shop: a grid of hand-printed trousers and dresses with prices", "The women's shop.", 1600, 889),
      shot("/work/juana/prints.webp", "Tilted rows of Juana de Arco photographs on the About page", "The About page.", 1600, 889),
      shot("/work/juana/categories.webp", "Men, Women and Kids category pictures on the Juana de Arco homepage", "Shop by category.", 1600, 889),
    ],
    outcome: "Live at juanadearcousa.com, selling on Webflow Ecommerce.",
    contentNeeds: [
      "Any collaborator credit (Atomic designed and built it).",
      "Brief, decisions and more visuals.",
    ],
  },
  {
    slug: "cartelier",
    name: "Cartelier Experiences",
    status: "published",
    featured: true,
    order: 3,
    home: [0, 1],
    purpose: "A private travel house, given a website as unhurried as its journeys.",
    overview:
      "Website design for Cartelier Experiences, a private travel company that shapes every journey around the traveller, from family milestones to front-row sport.",
    client: "Cartelier Experiences",
    sector: "Private travel",
    role: "Website design",
    credit: "Design by Atomic",
    services: ["Website design"],
    liveUrl: "https://www.cartelierexperiences.com/",
    domain: "cartelierexperiences.com",
    card: { src: "/img/work-cartelier.jpg", width: 1800, height: 1000 },
    hero: shot("/work/cartelier/hero.webp", "Cartelier Experiences homepage: a lone traveller under the northern lights", undefined, 2016, 1120),
    brief: [
      "Cartelier Experiences plans private journeys from Dubai and India in four forms: Personal Journeys, Signature Milestones, The Inner Circle, and The Live Pursuit, for sport and live events.",
      "Atomic designed the website. Development was not part of Atomic's work.",
    ],
    gallery: [
      shot("/work/cartelier/promises.webp", "Four promises section with a photograph and line drawings along a dotted route", "Four promises, along one route.", 1600, 889),
      shot("/work/cartelier/journeys.webp", "Journeys Around You section introducing Personal Journeys over a wetland photograph", "The four ways to travel.", 1600, 889),
      shot("/work/cartelier/standard.webp", "The Cartelier Standard: figures beside a photograph of a tiled courtyard", "The Cartelier Standard.", 1600, 889),
      shot("/work/cartelier/story.webp", "Our Story page opening on a traveller walking through red rock", "Our Story.", 1600, 889),
    ],
    outcome: "Live at cartelierexperiences.com.",
    credits: [
      { label: "Client", value: "Cartelier Experiences" },
      { label: "Design", value: "Atomic Designz" },
    ],
    contentNeeds: [
      "Development credit, if the team that built it can be named.",
      "Launch year, the brief and the design decisions worth crediting.",
      "Approval from Cartelier to feature the work, if needed.",
    ],
  },
  {
    slug: "co-store",
    name: "The Co Store",
    status: "published",
    order: 8,
    purpose: "Card games, puzzles and journals from Independent Creators, in a shop you browse from one panel.",
    overview:
      "A Shopify store for The Co Store, the product shop of Independent Creators. Atomic did the Shopify development.",
    client: "Independent Creators Co",
    sector: "Games, gifts and stationery",
    year: "2026",
    engagement: "direct",
    role: "Shopify development",
    credit: "Development by Atomic",
    services: ["Shopify development"],
    liveUrl: "https://thecostore.in/",
    domain: "thecostore.in",
    card: { src: "/img/work-co-store.jpg", width: 1800, height: 1000 },
    hero: shot("/work/co-store/hero.webp", "The Co Store homepage: 'we make things we wish existed' in heavy black type with coloured labels", undefined, 1800, 1000),
    gallery: [
      shot("/work/co-store/featured.webp", "Featured products panel with tabs, showing the card game Filmohgraphy with its price and buttons", "One panel for every product: tabs, pictures, price and buy.", 1800, 1000),
    ],
    outcome: "Live at thecostore.in, selling on Shopify.",
    contentNeeds: [
      "Design credit: who designed the store.",
      "Exactly which parts Atomic built (Geet calls it a store widget).",
      "Independent Creators' OK to feature the work.",
    ],
  },
  {
    slug: "revenuebase",
    name: "RevenueBase",
    status: "draft",
    inProgress: true,
    order: 9,
    purpose: "Direct SaaS engagement: website design, development and motion.",
    overview: "Work in progress. Not for publication until RevenueBase approves.",
    engagement: "direct",
    contentNeeds: [
      "Client approval to show the work publicly, and in what state.",
      "Approved visuals and description. No launch or results claims until it ships.",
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
