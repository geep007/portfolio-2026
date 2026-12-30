// Shared destinations. Every CTA on the site points at one of these, so a
// changed calendar link is a one-line edit.
export const contact = {
  calendar: "https://cal.com/geet-parmar",
  email: "geet@atomicdesignz.com",
  teardown: "mailto:geet@atomicdesignz.com?subject=Teardown",
};

/** Analytics. Both IDs are public (they ship in the page source). A tool with an
 * empty ID never loads, and nothing loads away from `host`, so local builds and
 * previews stay out of the numbers. See src/scripts/analytics.ts. */
export const analytics = {
  host: "www.atomicdesignz.com",
  /** GA4 → Admin → Data streams → Measurement ID, "G-XXXXXXXXXX". */
  ga4: "G-F0LWSBT6KW",
  /** Clarity → Settings → Overview → Project ID. */
  clarity: "zy5hblzj41",
};

export const social = [
  { label: "LinkedIn", href: "https://www.linkedin.com/company/atomic-designz1/" },
  { label: "Instagram", href: "https://www.instagram.com/geet.space_/" },
];

/** Webflow certification. Badges are the official files from Webflow's
 * partner resources (blue for light grounds, white for brand/dark grounds).
 * Both badges link to the verified partner profile. */
export const webflow = {
  label: "Webflow Certified Partner",
  profileUrl: "https://webflow.com/@geet-parmar001" as string | null,
  badge: {
    light: { src: "/badges/webflow-certified-partner-blue.svg", width: 156, height: 29 },
    dark: { src: "/badges/webflow-certified-partner-white.svg", width: 160, height: 33 },
  },
};

/** Primary navigation. Section links are root-relative so they work from
 * every page, not just the homepage. */
export const nav = [
  { label: "Home", href: "/" },
  { label: "Work", href: "/projects" },
  { label: "What we make", href: "/#services" },
  { label: "Studio", href: "/#studio" },
  { label: "FAQ", href: "/#faq" },
];

/** Menu and footer links: the primary nav plus pages that don't earn a
 * header slot. */
export const siteLinks = [...nav, { label: "Careers", href: "/careers" }];

/** Footer only. The page for studios stays out of the menu on purpose. */
export const footerLinks = [...siteLinks, { label: "For studios", href: "/studios" }];

/** Founder portrait: Geet's own photo from his Webflow partner profile. The
 * studio section also works without one (set to null). Never generate one. */
export const founder = {
  name: "Geet Parmar",
  portrait: {
    src: "/img/founder/geet.webp",
    width: 1000,
    height: 1000,
    alt: "Geet Parmar, founder of Atomic Designz, arms crossed against a blue wall",
  } as { src: string; width: number; height: number; alt: string } | null,
};
