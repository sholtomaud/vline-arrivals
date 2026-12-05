import { test, expect } from '@playwright/test';
import fs from 'node:fs';

// GTFS routes built from scraper/tests/make_gtfs.py, plus a regular PDF
// timetable that the index marks as a fallback.
const routes = JSON.parse(
  fs.readFileSync(
    new URL('../src/services/fixtures/gtfs-fixture.json', import.meta.url),
    'utf8'
  )
).routes;
const pdf = JSON.parse(
  fs.readFileSync(
    new URL('../src/services/fixtures/ballarat-fixture.json', import.meta.url),
    'utf8'
  )
);
const base = {
  url: '',
  temporary: false,
  validFrom: '2026-11-29',
  validTo: '2027-01-30',
};
const index = {
  hash: 'g1',
  timetables: [
    ...routes.map((r) => ({
      ...base,
      id: r.id,
      title: r.title,
      sha256: r.id,
      stations: r.stations,
      source: 'gtfs',
    })),
    {
      ...base,
      id: 'pdf',
      title: 'Wendouree - Melbourne',
      sha256: 'p',
      source: 'pdf',
      fallback: true,
      stations: ['Southern Cross', 'Wendouree', 'BALLARAT arr 11.50'],
    },
  ],
};

test.use({ serviceWorkers: 'block' });

test('GTFS data: fallback PDFs are not downloaded and pickers list official names', async ({
  page,
}) => {
  const fetched = [];
  await page.route('**/data/index.json', (r) => r.fulfill({ json: index }));
  await page.route('**/data/timetables/*.json', (r) => {
    const id = r.request().url().split('/').pop().replace('.json', '');
    fetched.push(id);
    const route = routes.find((x) => x.id === id);
    return r.fulfill({ json: route ?? pdf });
  });
  // Wednesday 2 December 2026, 17:57 in Melbourne: works week, train then coach.
  await page.clock.setFixedTime(new Date('2026-12-02T06:57:00Z'));
  await page.goto('./');
  await expect(page.locator('[data-status]')).toContainText(
    '2 timetables on this phone'
  );
  expect(fetched.sort()).toEqual(routes.map((r) => r.id).sort());
  await page.getByRole('combobox', { name: 'To' }).click();
  await expect(page.getByRole('option', { name: 'Wendouree' })).toBeVisible();
  const options = await page.getByRole('option').allTextContents();
  await page.keyboard.press('Escape');
  expect(options).toContain('Wendouree');
  expect(options.some((o) => /\d|\barr\b/.test(o))).toBe(false);
  await page.getByRole('button', { name: 'Departing now' }).click();
  await expect(page.locator('[data-eta]')).toHaveText('19:36');
  await expect(page.locator('[data-assumption]')).toContainText(
    'change at Ballarat'
  );
});
