// Approved quotes only, kept verbatim from the LinkedIn recommendations they
// came from. Adding one is a content edit: append an entry, set `order`.
//
// `portrait` stays undefined until an approved photo is supplied — the card
// then renders its text-only variant. Never fill it with a stock or generated
// face.

export type Testimonial = {
  id: string;
  quote: string;
  name: string;
  role: string;
  company: string;
  date?: string;
  /** Project slug from projects.ts, when the quote is about a specific build. */
  project?: string;
  portrait?: { src: string; width: number; height: number };
  order: number;
};

export const testimonials: Testimonial[] = [
  {
    id: "chimene-creo",
    quote:
      "Working with Geet has been a truly smooth and reliable experience. He is not only skilled in his craft but also incredibly proactive, communicative, and solution-driven.",
    name: "Chiméne Adoptie",
    role: "Founder & Creative Strategist",
    company: "CREO Agency",
    date: "July 2025",
    project: "creo",
    order: 1,
  },
  {
    id: "natasha-icc",
    quote:
      "Geet and the team at Atomic Designz were instrumental in bringing our website to life. Their cooperative approach and on-time delivery meant minimal back-and-forth for us.",
    name: "Natasha Bandodkar",
    role: "Co-Founder & Lead Strategist",
    company: "Independent Creators Co",
    date: "June 2025",
    order: 2,
  },
];

export const orderedTestimonials = [...testimonials].sort((a, b) => a.order - b.order);

export const testimonialFor = (slug: string) =>
  orderedTestimonials.find((t) => t.project === slug);
