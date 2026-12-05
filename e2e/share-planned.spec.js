import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs';

// A Ballarat line with approximate real coordinates (scraper/tests/make_gtfs_onboard.py):
// the 17:38 and 17:58 Southern Cross - Wendouree on weekdays, platform 8 at Southern Cross.
const routes = JSON.parse(
  fs.readFileSync(
    new URL(
      '../src/services/fixtures/gtfs-onboard-fixture.json',
      import.meta.url
    ),
    'utf8'
  )
).routes;
const base = {
  url: '',
  temporary: false,
  validFrom: '2026-11-29',
  validTo: '2027-01-30',
  source: 'gtfs',
};
const index = {
  hash: 'onboard',
  timetables: routes.map((r) => ({
    ...base,
    id: r.id,
    title: r.title,
    sha256: r.id,
    stations: r.stations,
  })),
};
const at = (hhmm) => new Date(`2026-12-04T${hhmm}:00+11:00`); // Friday, Melbourne summer time
const SOUTHERN_CROSS = { latitude: -37.8184, longitude: 144.9525 };

test.use({
  serviceWorkers: 'block',
  permissions: ['geolocation'],
  geolocation: SOUTHERN_CROSS,
});

test.beforeEach(async ({ page }) => {
  await page.route('**/data/index.json', (r) => r.fulfill({ json: index }));
  await page.route('**/data/timetables/*.json', (r) =>
    r.fulfill({ json: routes.find((x) => r.request().url().includes(x.id)) })
  );
  await page.addInitScript(() => {
    window.__vibrations = [];
    navigator.vibrate = (pattern) => (window.__vibrations.push(pattern), true);
  });
});

async function accessible(page, state) {
  const { violations } = await new AxeBuilder({ page })
    .withTags([
      'wcag2a',
      'wcag2aa',
      'wcag21a',
      'wcag21aa',
      'wcag22aa',
      'best-practice',
    ])
    .analyze();
  expect(
    violations.map(
      (v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`
    ),
    state
  ).toEqual([]);
}

test('share before a trip: the service on the board', async ({
  page,
  context,
}) => {
  await context.addInitScript(() => {
    localStorage.setItem(
      'vline-arrivals:settings',
      JSON.stringify({
        from: 'Southern Cross',
        home: 'Wendouree',
        contactName: 'Mum',
        contactTel: '0412345678',
      })
    );
    navigator.share = async (data) => {
      window.__shared = data;
    };
  });
  await page.clock.setFixedTime(at('17:40'));
  await page.goto('./');
  const share = page.getByRole('button', { name: 'Send with another app' });
  // Beside "Departing now", before any trip.
  await expect(
    page.getByRole('button', { name: 'Departing now' })
  ).toBeVisible();
  await share.click();
  expect(await page.evaluate(() => window.__shared)).toEqual({
    text: 'Catching the 17:58 🚆 ETA Wendouree 19:23',
  });
  // Or the one you tapped.
  await page.locator('.dep', { hasText: '17:38' }).click();
  await share.click();
  expect(await page.evaluate(() => window.__shared)).toEqual({
    text: 'On the 17:38 🚆 ETA Wendouree 19:03',
  });
  await accessible(page, 'share before a trip');
});
