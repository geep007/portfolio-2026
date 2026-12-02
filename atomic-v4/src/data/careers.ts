// Open roles for /careers. The LinkedIn hiring posts link straight to a role
// with its anchor, e.g. /careers#webflow-intern, so treat each `id` as a
// public URL: rename one only with a redirect in mind.
//
// Rules this file keeps:
// - Role names match the options in the application form exactly, so a
//   candidate can find the one they read about.
// - Location, hours, employment type, stipend, salary and start dates are
//   left out until they're decided. Add them as `details` rows when they are.

/** The published responder link of the "Atomic Designz Application" Google
 * Form. Every Apply button reads it from here. Never the editor URL. */
export const applicationForm =
  "https://docs.google.com/forms/d/e/1FAIpQLSf2FMgTriOsJeYLqLIvGIqo_tKFG0mIvvC3c08GAXFKGPD1kg/viewform";

export type Role = {
  id: string;
  /** Exactly as the form lists it. */
  title: string;
  kind: string;
  overview: string;
  owns: string[];
  lookingFor: string[];
  /** Confirmed hiring details only, e.g. { label: "Location", value: "Remote" }. */
  details?: { label: string; value: string }[];
};

export const roles: Role[] = [
  {
    id: "webflow-intern",
    title: "Webflow Development Intern",
    kind: "Internship",
    overview:
      "Help build upcoming client websites in Webflow. You'll start by filling CMS collections, building straightforward pages from existing designs and components, and checking pages before they go to review. A Webflow developer briefs each assignment and works through it with you.",
    owns: [
      "Adding and updating CMS content, including checking links, images and page formatting.",
      "Building straightforward pages from Figma with the project's existing components and class conventions.",
      "Checking layouts across screen sizes and flagging issues before you hand work over for review.",
      "Working with a Webflow developer who briefs your assignments and reviews your first page or template before you build the rest of a batch.",
    ],
    lookingFor: [
      "You know the Webflow fundamentals: classes, components, CMS collections and responsive breakpoints.",
      "You notice the details: a broken link, a stretched image, a heading one size off.",
      "You ask a clear question when a brief is unclear, rather than guessing.",
      "A personal, coursework or practice project is a valid work sample.",
    ],
  },
  {
    id: "delivery-lead",
    title: "Senior Webflow Developer / Delivery Lead",
    kind: "Senior role",
    overview:
      "A hands-on development role with responsibility for delivery. You'll build the hardest parts of client sites, coordinate the work of a small development team, and own final QA and handoff.",
    owns: [
      "Webflow builds from Figma through launch: CMS architecture, responsive implementation, and custom code or integrations where a project needs them.",
      "Turning project scope into weekly priorities, delegating work to the mid-level developer and the intern, and reviewing what they build.",
      "Flagging blockers and delivery risks early. You keep Geet informed and handle routine delivery updates, as agreed with the team.",
      "Final QA, launch readiness, and a handoff the client can actually use.",
      "Using AI where it helps, and being able to explain how you verify what ships.",
    ],
    lookingFor: [
      "You've personally shipped production Webflow sites.",
      "You can walk us through how you coordinated a build, handled a blocker, and decided a site was ready to launch.",
      "GSAP, custom interactions and creative development are a plus.",
    ],
  },
];
