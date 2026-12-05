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
const HALFWAY_BM_BALLAN = { latitude: -37.64375, longitude: 144.33255 };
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

test('following by GPS: when it last updated, and where you are on the line', async ({
  page,
  context,
}) => {
  await page.clock.setFixedTime(at('17:40'));
  await page.goto('./');
  await page.locator('.dep', { hasText: '17:38' }).click();
  await expect(page.locator('[data-line] .line-caption')).toHaveText(
    'Southern Cross to Wendouree: Direct, 6 stops on the way'
  );
  await page.getByRole('button', { name: "I'm on the 17:38" }).click();
  await expect(page.locator('[data-updated]')).toBeHidden();
  await page.getByRole('button', { name: 'Follow by GPS' }).click();
  await expect(page.locator('[data-updated]')).toHaveText('Updated 17:40:00');

  // 18:37, halfway between Bacchus Marsh and Ballan: 12 minutes late.
  await page.clock.setFixedTime(new Date('2026-12-04T18:37:20+11:00'));
  await context.setGeolocation(HALFWAY_BM_BALLAN);
  await expect(page.locator('[data-chip]')).toHaveText('12 min late');
  await expect(page.locator('[data-updated]')).toHaveText('Updated 18:37:20');
  const line = page.locator('[data-line]');
  await expect(line.locator('.line-caption')).toHaveText(
    /Next stop Ballan, about 18:46 \(GPS\)$/
  );
  await expect(line.locator('.line-train--gps')).toHaveCount(1);
  await expect(line.locator('.line-stop.is-passed')).toHaveCount(5);
  await accessible(page, 'GPS updated and the line');

  // No fix for two minutes: still shown, marked as old.
  await page.clock.setFixedTime(new Date('2026-12-04T18:39:30+11:00'));
  await expect(page.locator('[data-updated]')).toHaveClass(/updated--stale/);
});
