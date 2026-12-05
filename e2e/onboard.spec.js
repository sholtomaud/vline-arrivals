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
const NEAR_WENDOUREE = { latitude: -37.54204, longitude: 143.83076 }; // 80% of the way from Ballarat
const WENDOUREE = { latitude: -37.5378, longitude: 143.8236 };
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

test('follow the trip by GPS: live delay, stop alarm, arrived', async ({
  page,
  context,
}) => {
  await context.addInitScript(() =>
    localStorage.setItem(
      'vline-arrivals:settings',
      JSON.stringify({
        from: 'Southern Cross',
        home: 'Wendouree',
        contactName: 'Mum',
        contactTel: '0412345678',
      })
    )
  );
  await page.clock.setFixedTime(at('17:40'));
  await page.goto('./');
  await page.locator('.dep', { hasText: '17:38' }).click();
  await expect(page.locator('[data-legs]')).toContainText('Platform 8');
  await page.getByRole('button', { name: "I'm on the 17:38" }).click();
  await expect(page.locator('[data-chip]')).toHaveText('On time');

  await page.getByRole('button', { name: 'Follow by GPS' }).click();
  await expect(
    page.getByRole('button', { name: 'Stop following' })
  ).toBeVisible();
  await expect(page.locator('[data-live]')).toContainText(
    'near Southern Cross'
  );
  await accessible(page, 'following by GPS');

  // 18:37, halfway between Bacchus Marsh (18:16) and Ballan (18:34): 12 minutes late.
  await page.clock.setFixedTime(at('18:37'));
  await context.setGeolocation(HALFWAY_BM_BALLAN);
  await expect(page.locator('[data-chip]')).toHaveText('12 min late');
  await expect(page.locator('[data-eta]')).toHaveText('19:15');
  await expect(
    page.getByRole('link', { name: 'Text Mum: ETA 19:15' })
  ).toBeVisible();
  await expect(page.locator('[data-assumption]')).toContainText(
    'Following you by GPS'
  );

  // Nearly there: the alarm.
  await page.clock.setFixedTime(at('19:14'));
  await context.setGeolocation(NEAR_WENDOUREE);
  await expect(page.getByRole('alert')).toContainText('Wendouree is next');
  expect(await page.evaluate(() => window.__vibrations.length)).toBe(1);
  await accessible(page, 'stop alarm');
  await page.getByRole('button', { name: "OK, I'm awake" }).click();
  await expect(page.getByRole('alert')).toBeHidden();

  // At the station: arrived, one tap to tell Mum.
  await page.clock.setFixedTime(at('19:15'));
  await context.setGeolocation(WENDOUREE);
  await expect(
    page.getByRole('heading', { name: 'Arrived at Wendouree?' })
  ).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Text Mum: arrived' })
  ).toHaveAttribute(
    'href',
    'sms:0412345678?&body=Arrived%20at%20Wendouree%20%F0%9F%9A%86'
  );
  await accessible(page, 'arrived');
  await page.getByRole('button', { name: 'End trip' }).first().click();
  await expect(page.locator('[data-arrived]')).toBeHidden();
  await expect(
    page.getByRole('button', { name: 'Departing now' })
  ).toBeVisible();
});

test('GPS corrects a wrong "Departing now" guess', async ({
  page,
  context,
}) => {
  // At 18:00 "Departing now" assumes the 17:58, 2 minutes late...
  await page.clock.setFixedTime(at('18:00'));
  await page.goto('./');
  await page.getByRole('button', { name: 'Departing now' }).click();
  await expect(page.locator('[data-board-title]')).toHaveText(
    'On the 17:58 train'
  );
  // ...but at 18:37 you're halfway to Ballan: that's the 17:38, 12 minutes late.
  await page.getByRole('button', { name: 'Follow by GPS' }).click();
  await page.clock.setFixedTime(at('18:37'));
  await context.setGeolocation(HALFWAY_BM_BALLAN);
  await expect(page.locator('[data-board-title]')).toHaveText(
    'On the 17:38 train'
  );
  await expect(page.locator('[data-chip]')).toHaveText('12 min late');
  await expect(page.locator('[data-eta]')).toHaveText('19:15');
});

test('a coach that must be booked says so', async ({ page }) => {
  await page.clock.setFixedTime(at('18:30'));
  await page.goto('./');
  const from = page.getByRole('combobox', { name: 'From' });
  await expect(page.locator('.dep').first()).toBeVisible();
  await from.click();
  await page.keyboard.type('Ballarat');
  await page.keyboard.press('Enter');
  const to = page.getByRole('combobox', { name: 'To' });
  await to.click();
  await page.keyboard.type('Daylesford');
  await page.keyboard.press('Enter');
  await expect(page.locator('.dep').first()).toContainText('book ahead');
  await expect(page.locator('[data-legs]')).toContainText(
    'Book this coach ahead'
  );
  await expect(
    page.getByRole('link', { name: '1800 800 007' })
  ).toHaveAttribute('href', 'tel:1800800007');
});
