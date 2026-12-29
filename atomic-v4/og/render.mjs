// Renders front-door.html to public/og-front-door.jpg (every page but careers)
// and card.html to public/og-careers.jpg. X and others cache a card by its
// address, so give a redesigned card a new file name.
// Run: node og/render.mjs (needs Playwright from ../capture).
import { chromium } from '../../capture/node_modules/playwright/index.mjs';
const here = new URL('.', import.meta.url);
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
for (const [page, out] of [['front-door.html', 'og-front-door.jpg'], ['card.html?v=careers', 'og-careers.jpg']]) {
  await p.goto(new URL(page, here).href);
  await p.waitForSelector('body[data-ready]');
  await p.screenshot({ path: new URL(`../public/${out}`, here).pathname, type: 'jpeg', quality: 88 });
}
await b.close();
