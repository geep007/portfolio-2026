// Renders card.html to public/og.jpg and public/og-careers.jpg.
// Run: node og/render.mjs (needs Playwright from ../capture).
import { chromium } from '../../capture/node_modules/playwright/index.mjs';
const here = new URL('.', import.meta.url);
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
for (const [v, out] of [['site', 'og.jpg'], ['careers', 'og-careers.jpg']]) {
  await p.goto(new URL(`card.html?v=${v}`, here).href);
  await p.waitForSelector('body[data-ready]');
  await p.screenshot({ path: new URL(`../public/${out}`, here).pathname, type: 'jpeg', quality: 88 });
}
await b.close();
