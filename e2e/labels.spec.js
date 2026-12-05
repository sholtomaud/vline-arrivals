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

test('the timetable labels its times Depart and Arrive', async ({ page }) => {
  await page.clock.setFixedTime(at('17:40'));
  await page.goto('./');
  const row = page.locator('.dep', { hasText: '17:38' });
  await expect(row.locator('.dep-time')).toHaveText('Depart 17:38');
  await expect(row.locator('.dep-arr')).toHaveText(/^,?\s*Arrive 19:03$/);
  // One name for the whole row, read in order.
  await expect(row).toHaveAccessibleName(/^Depart 17:38 .+, Arrive 19:03$/);
  // The label sits above the time.
  const label = await row.locator('.dep-time .dep-label').boundingBox();
  const time = await row.locator('.dep-time .dep-clock').boundingBox();
  expect(label.y + label.height).toBeLessThanOrEqual(time.y + 1);
  await accessible(page, 'labelled timetable');
});

test('"Updated" sits above the delay', async ({ page, context }) => {
  await page.clock.setFixedTime(at('17:40'));
  await page.goto('./');
  await page.locator('.dep', { hasText: '17:38' }).click();
  await page.getByRole('button', { name: "I'm on the 17:38" }).click();
  await page.getByRole('button', { name: 'Follow by GPS' }).click();
  await page.clock.setFixedTime(new Date('2026-12-04T18:37:20+11:00'));
  await context.setGeolocation(HALFWAY_BM_BALLAN);
  const chip = page.locator('[data-board] [data-chip]');
  const updated = page.locator('[data-board] [data-updated]');
  await expect(chip).toHaveText('12 min late');
  await expect(updated).toHaveText('Updated 18:37:20');
  const u = await updated.boundingBox();
  const c = await chip.boundingBox();
  expect(u.y + u.height).toBeLessThanOrEqual(c.y + 1);
});

test('no "eta" beside an empty time', async ({ page }) => {
  await page.clock.setFixedTime(at('20:30'));
  await page.goto('./');
  await expect(page.locator('[data-board-title]')).toHaveText(
    'No more services today'
  );
  await expect(page.locator('[data-eta]')).toHaveText('--:--');
  await expect(page.locator('[data-eta-label]')).toBeHidden();
  await page.clock.setFixedTime(at('17:40'));
  await page.reload();
  await expect(page.locator('[data-eta-label]')).toBeVisible();
});
