// Concept identities, shown inside Selected work beside client projects. Work
// nobody commissioned, and every entry says so. To add one, set `show`, give it
// a landing page and set `after` to the project it follows.
//
// Rules: a real company is always named as one that didn't ask for the work,
// and the pieces use only that company's own published words.
import type { Media } from "./projects";

export type Concept = {
  slug: string;
  name: string;
  /** What is made visible, in one line. */
  line: string;
  /** Whose brand it is. */
  status: string;
  video: { src: string; poster: string; width: number; height: number; alt: string };
  show: boolean;
  /** Landing page for the identity, and its picture. */
  page?: { href: string; picture: Media };
  /** A still beside the moving poster. */
  poster?: Media;
  /** Slug of the client project it follows. */
  after?: string;
};

const v = (slug: string, alt: string) => ({
  src: `/concepts/${slug}.mp4`,
  poster: `/concepts/${slug}.jpg`,
  width: 864,
  height: 1080,
  alt,
});

export const concepts: Concept[] = [
  {
    slug: "octapulse",
    name: "OctaPulse",
    line: "Cameras measure every fish on a farm, so the identity is a fish turning into its own measurements.",
    status: "Real company, not commissioned",
    video: v("octapulse", "A trout on an orange and teal ground turns into an outline with its measurements"),
    show: true,
    after: "surreal",
    page: {
      href: "/concepts/octapulse",
      picture: { kind: "image", src: "/concepts/octapulse-page.webp", width: 2010, height: 1118, alt: "OctaPulse landing page: a trout, half photograph and half measured outline" },
    },
    poster: { kind: "image", src: "/concepts/octapulse-poster.webp", width: 1080, height: 1350, alt: "OctaPulse poster: an engraved steelhead with rings drawn around it" },
  },
  {
    slug: "cascade-space",
    name: "Cascade Space",
    line: "Small dishes listen to spacecraft together. The sky is the pattern their signals make.",
    status: "Real company, not commissioned",
    video: v("cascade-space", "A row of small satellite dishes under a green sky full of slow wave patterns"),
    show: false,
  },
  {
    slug: "taal",
    name: "Taal",
    line: "Groundwater, read without digging. Every step in the pattern is half a metre of depth.",
    status: "Invented company",
    video: v("taal", "A stepwell seen from above, drawn in red and cream triangles, fills with green water"),
    show: false,
  },
  {
    slug: "isochrome",
    name: "Isochrome",
    line: "Climbing gear, with the load it carries printed on the pack.",
    status: "Invented company",
    video: v("isochrome", "A steel carabiner between two ropes over orange and black stress bands"),
    show: false,
  },
];

export const shownConcepts = concepts.filter((c) => c.show);
