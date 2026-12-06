import { test, expect } from '@playwright/test';
import fs from 'node:fs';

// The link preview (LinkedIn, Slack, Messages, …): Open Graph and Twitter
// card tags, with absolute URLs, and a 1200 x 627 image.
const SITE = 'https://sholtomaud.github.io/vline-arrivals/';

test('a shared link shows a title, a description and a large picture', async ({
  page,
}) => {
  await page.goto('./');
  const meta = (key) =>
    page
      .locator(`meta[property="${key}"], meta[name="${key}"]`)
      .first()
      .getAttribute('content');
  expect(await meta('og:title')).toBe('Arrivals: when will I get home?');
  expect(await meta('og:description')).toMatch(/Victoria.*offline/);
  expect(await meta('og:url')).toBe(SITE);
  expect(await meta('og:type')).toBe('website');
  expect(await meta('og:image')).toBe(`${SITE}social-card.png`);
  expect(await meta('og:image:width')).toBe('1200');
  expect(await meta('og:image:height')).toBe('627');
  expect(await meta('og:image:alt')).toMatch(/phone/);
  expect(await meta('twitter:card')).toBe('summary_large_image');

  // The picture itself is published, and is 1200 x 627.
  const res = await page.request.get('./social-card.png');
  expect(res.ok()).toBe(true);
  const png = await res.body();
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 627]);
  expect(
    fs.existsSync(new URL('../public/social-card.png', import.meta.url))
  ).toBe(true);
});
