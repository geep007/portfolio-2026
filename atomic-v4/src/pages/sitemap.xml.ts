// Built at build time from the same project list the pages use, so a draft
// can never reach the sitemap. Lab pages (/aval) stay out on purpose.
import type { APIRoute } from "astro";
import { publishedProjects } from "../data/projects";

export const GET: APIRoute = ({ site }) => {
  const base = site ?? new URL("https://www.atomicdesignz.com");
  const pages = [
    { path: "/", priority: "1.0" },
    { path: "/projects", priority: "0.8" },
    { path: "/careers", priority: "0.6" },
    { path: "/studios", priority: "0.5" },
    ...publishedProjects.map((p) => ({ path: `/projects/${p.slug}`, priority: "0.7" })),
  ];

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages
  .map(
    (p) => `  <url>
    <loc>${new URL(p.path, base).href}</loc>
    <changefreq>monthly</changefreq>
    <priority>${p.priority}</priority>
  </url>`,
  )
  .join("\n")}
</urlset>
`;

  return new Response(body, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
};
