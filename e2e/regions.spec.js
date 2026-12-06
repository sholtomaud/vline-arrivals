import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const every = (first, gap, n) =>
  Array.from({ length: n }, (_, i) => first + gap * i);
const table = (names, hops, starts) => ({
  direction: null,
  dayLabel: 'GTFS calendar',
  days: { weekdays: [0, 1, 2, 3, 4, 5, 6], publicHolidays: false, dates: [] },
  stations: names,
  services: starts.map((start) => ({
    mode: 'TRAIN',
    note: null,
    stops: names.map((_, k) => [k, start + hops[k], start + hops[k], '']),
  })),
});
const indexOf = (t, stations, hash) => ({
  hash,
  timetables: [
    {
      id: t.id,
      title: t.title,
      url: '',
      source: 'gtfs',
      temporary: false,
      validFrom: null,
      validTo: null,
      sha256: t.id,
      stations,
      sections: ['Train'],
    },
  ],
});
// Ipswich to Roma Street every 15 minutes; Southern Cross to Wendouree every 20.
const SEQ = ['Ipswich', 'Darra', 'Roma Street'];
const seq = {
  id: 'gtfs-seq-IPRS',
  title: 'Ipswich - Roma Street',
  tables: [table(SEQ, [0, 25, 48], every(5 * 60, 15, 70))],
};
const VIC = ['Southern Cross', 'Footscray', 'Wendouree'];
const vic = {
  id: 'gtfs-1-BAL',
  title: 'Ballarat',
  tables: [table(VIC, [0, 8, 85], every(5 * 60, 20, 54))],
};

test.use({ serviceWorkers: 'block', timezoneId: 'Australia/Brisbane' });

async function serve(page) {
  await page.route('**/data/regions/seq/index.json', (r) =>
    r.fulfill({ json: indexOf(seq, SEQ, 'seq') })
  );
  await page.route('**/data/regions/seq/timetables/*.json', (r) =>
    r.fulfill({ json: seq })
  );
  await page.route('**/data/index.json', (r) =>
    r.fulfill({ json: indexOf(vic, VIC, 'vic') })
  );
  await page.route('**/data/timetables/*.json', (r) =>
    r.fulfill({ json: vic })
  );
}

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

// 07:05 in Brisbane (no daylight saving: +10:00).
const BRISBANE_0705 = new Date('2026-12-07T07:05:00+10:00');

async function pick(page, label, name) {
  await page.getByRole('combobox', { name: label }).fill(name);
  await page.getByRole('option', { name, exact: true }).click();
}

test("a phone in Brisbane starts in South East Queensland, on Brisbane's clock", async ({
  page,
}) => {
  await serve(page);
  await page.clock.setFixedTime(BRISBANE_0705);
  await page.goto('./');
  await expect(page.getByRole('combobox', { name: 'From' })).toHaveValue('');
  await page.getByRole('combobox', { name: 'From' }).fill('Ips');
  await expect(
    page.getByRole('group', { name: 'Train stations' })
  ).toContainText('Ipswich');
  await page.getByRole('option', { name: 'Ipswich', exact: true }).click();
  await pick(page, 'To', 'Roma Street');
  // The 07:15 from Ipswich gets to Roma Street at 08:03.
  await expect(page.locator('[data-board-title]')).toHaveText(
    'Next train 07:15'
  );
  await expect(page.locator('[data-eta]')).toHaveText('08:03');
  await expect(page.locator('[data-credit]')).toContainText(
    "Translink's South East Queensland GTFS feed"
  );
  await expect(page.locator('[data-credit-vic]')).toBeHidden();
  await accessible(page, 'South East Queensland');

  // The app is "Arrivals" everywhere; the header names the region.
  await expect(page.locator('[data-brand]')).toHaveText('Arrivals');
  await expect(
    page.getByRole('banner').getByRole('combobox', { name: 'Region' })
  ).toHaveValue('seq');
  await page.goto('./settings');
  await expect(page.getByRole('combobox', { name: 'Trains in' })).toHaveValue(
    'seq'
  );
  await expect(
    page.getByRole('radio', { name: /^Your ETA/ })
  ).toHaveAccessibleName('Your ETA: "Leaving now 🚆 ETA Roma Street 19:22"');
  // Metro is Victoria's.
  await expect(page.getByRole('group', { name: /Metro trains/ })).toBeHidden();
  await accessible(page, 'Settings in South East Queensland');
});

test('switching region keeps each region its own trip', async ({ page }) => {
  await serve(page);
  await page.clock.setFixedTime(BRISBANE_0705);
  await page.goto('./');
  await pick(page, 'From', 'Ipswich');
  await pick(page, 'To', 'Roma Street');

  await page.goto('./settings');
  await page.getByRole('combobox', { name: 'Trains in' }).selectOption('vic');
  await expect(page.locator('[data-locate-status]')).toHaveText(
    'Now showing Victoria.'
  );
  await page.goto('./');
  await expect(page.getByRole('combobox', { name: 'From' })).toHaveValue(
    'Southern Cross'
  );
  await expect(page.getByRole('combobox', { name: 'To' })).toHaveValue(
    'Wendouree'
  );
  // 07:05 in Brisbane is 08:05 in Melbourne: the next is the 08:20.
  await expect(page.locator('[data-board-title]')).toHaveText(
    'Next train 08:20'
  );
  await expect(page.locator('[data-brand]')).toHaveText('Arrivals');

  await page.goto('./settings');
  await page.getByRole('combobox', { name: 'Trains in' }).selectOption('seq');
  await page.goto('./');
  await expect(page.getByRole('combobox', { name: 'From' })).toHaveValue(
    'Ipswich'
  );
  await expect(page.locator('[data-eta]')).toHaveText('08:03');
});

test('"Use my location" picks the region you are in; ask for one that is missing', async ({
  page,
  context,
}) => {
  await serve(page);
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({ latitude: -31.9523, longitude: 115.8613 });
  await page.clock.setFixedTime(BRISBANE_0705);
  await page.goto('./settings');
  await page.getByRole('button', { name: 'Use my location' }).click();
  await expect(page.locator('[data-locate-status]')).toHaveText(
    "You're in Perth."
  );
  await expect(page.getByRole('combobox', { name: 'Trains in' })).toHaveValue(
    'perth'
  );

  await context.setGeolocation({ latitude: -33.8688, longitude: 151.2093 });
  await page.getByRole('button', { name: 'Use my location' }).click();
  await expect(page.locator('[data-locate-status]')).toHaveText(
    'No region covers where you are yet. Ask for it below.'
  );
  const ask = page.getByRole('link', { name: 'Ask for another region' });
  await expect(ask).toHaveAttribute(
    'href',
    /^https:\/\/github\.com\/sholtomaud\/vline-arrivals\/issues\/new\?title=Add\+a\+region/
  );
});
