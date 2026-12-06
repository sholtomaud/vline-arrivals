/**
 * Draws the link-preview card (LinkedIn, Slack, …) for the Open Graph tags
 * in index.html: scripts/social/card.html at 1200 x 627 into
 * public/social-card.png. The phone shows board.png, the CI-made reference
 * screenshot of the board (e2e/visual.spec.js-snapshots/board-light-…).
 * Run: node scripts/social/make-card.ts
 */
import { chromium } from '@playwright/test';

const card = new URL('./card.html', import.meta.url).href;
const out = new URL('../../public/social-card.png', import.meta.url).pathname;

// CHROMIUM=/path/to/chrome when Playwright's own build isn't installed.
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || undefined,
});
const page = await browser.newPage({ viewport: { width: 1200, height: 627 } });
await page.goto(card);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: out });
await browser.close();
console.log(`wrote ${out}`);
