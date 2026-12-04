import { test, expect } from '@playwright/test';
import fs from 'node:fs';

// Serve the parsed mock timetable instead of the scraped data, and freeze
// the clock at 17:57 on Friday 4 December 2026 in Melbourne (06:57 UTC).
const fixture = JSON.parse(
  fs.readFileSync(
    new URL('../src/services/fixtures/ballarat-fixture.json', import.meta.url),
    'utf8'
  )
);
const stations = [...new Set(fixture.tables.flatMap((t) => t.stations))];
const index = {
  hash: 'h1',
  timetables: [
    {
      id: 'fixture',
      title: fixture.title,
      url: '',
      temporary: false,
      validFrom: '2026-08-23',
      validTo: null,
      sha256: 'abc',
      stations,
    },
  ],
};

// The production build's service worker would fetch data itself, past the mocks.
test.use({ serviceWorkers: 'block' });

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-04T06:57:00Z'));
  await page.route('**/data/index.json', (r) => r.fulfill({ json: index }));
  await page.route('**/data/timetables/fixture.json', (r) =>
    r.fulfill({ json: fixture })
  );
});

test('shows the next direct services with defaults', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('input[name=from]')).toHaveValue('Southern Cross');
  await expect(page.locator('input[name=home]')).toHaveValue('Wendouree');
  await expect(page.locator('[data-upcoming] li').first()).toContainText(
    '17:58'
  );
  await expect(page.locator('[data-status]')).toContainText(
    '1 timetable on this device'
  );
});

test('departing now assumes the previous train is late', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('[data-upcoming] li').first()).toBeVisible();
  await page.getByRole('button', { name: /departing now/i }).click();
  await expect(page.locator('[data-eta]')).toHaveText('19:22');
  await expect(page.locator('[data-assumption]')).toContainText('17:38');
  await expect(page.locator('[data-assumption]')).toContainText('19 min late');
  // Correct the guess to the next service, which is on time.
  await page.getByRole('button', { name: 'Actually on the 17:58' }).click();
  await expect(page.locator('[data-eta]')).toHaveText('19:27');
});

test('defaults persist across reloads', async ({ page }) => {
  await page.goto('./');
  await page.locator('input[name=home]').fill('Ballan');
  await page.locator('input[name=home]').dispatchEvent('change');
  await page.reload();
  await expect(page.locator('input[name=home]')).toHaveValue('Ballan');
  await expect(page.locator('[data-upcoming] li').first()).toContainText(
    '17:58'
  );
});

test('a matching overall hash skips downloading timetables', async ({
  page,
}) => {
  await page.goto('./');
  await expect(page.locator('[data-status]')).toContainText('1 just updated');
  let fetched = 0;
  page.on('request', (req) => {
    if (req.url().includes('/data/timetables/')) fetched++;
  });
  await page.reload();
  await expect(page.locator('[data-status]')).toContainText('all up to date');
  expect(fetched).toBe(0);
});

test("this week's temporary timetable: train to Ballarat, coach to Wendouree", async ({
  page,
}) => {
  const temp = JSON.parse(
    fs.readFileSync(
      new URL(
        '../src/services/fixtures/ballarat-temporary-fixture.json',
        import.meta.url
      ),
      'utf8'
    )
  );
  const both = {
    hash: 'h2',
    timetables: [
      ...index.timetables,
      {
        ...index.timetables[0],
        id: 'temp',
        title: temp.title,
        temporary: true,
        validFrom: '2026-11-30',
        validTo: '2026-12-06',
      },
    ],
  };
  await page.route('**/data/index.json', (r) => r.fulfill({ json: both }));
  await page.route('**/data/timetables/temp.json', (r) =>
    r.fulfill({ json: temp })
  );
  await page.goto('./');
  await expect(page.locator('[data-upcoming] li').first()).toContainText(
    'change at Ballarat (coach)'
  );
  await page.getByRole('button', { name: /departing now/i }).click();
  await expect(page.locator('[data-eta]')).toHaveText('19:31');
  await expect(page.locator('[data-assumption]')).toContainText(
    'change at Ballarat'
  );
  await expect(page.locator('[data-assumption]')).toContainText(
    'temporary timetable'
  );
});
