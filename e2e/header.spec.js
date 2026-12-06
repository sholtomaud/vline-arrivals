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

test.use({ serviceWorkers: 'block', timezoneId: 'Australia/Melbourne' });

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

const MELBOURNE_0805 = new Date('2026-12-07T08:05:00+11:00');

test('the header: "Arrivals", the region to switch, and a menu', async ({
  page,
}) => {
  await serve(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.clock.setFixedTime(MELBOURNE_0805);
  await page.goto('./');
  const header = page.getByRole('banner');
  await expect(header.getByRole('link', { name: 'Arrivals' })).toBeVisible();
  const region = header.getByRole('combobox', { name: 'Region' });
  await expect(region).toHaveValue('vic');
  await expect(region.locator('option:checked')).toHaveText('Victoria');
  // The region is set in a different type from the app's name.
  const fonts = await page.evaluate(() => [
    getComputedStyle(document.querySelector('[data-brand]')).fontFamily,
    getComputedStyle(document.querySelector('[data-region-select]')).fontFamily,
  ]);
  expect(fonts[0]).not.toEqual(fonts[1]);
  // The menu: labelled, and a full-size target.
  const menu = header.getByRole('button', { name: 'Menu' });
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  const box = await menu.boundingBox();
  expect(box.width).toBeGreaterThanOrEqual(44);
  expect(box.height).toBeGreaterThanOrEqual(44);
  // Everything fits on one row.
  const row = await header.locator('.nav-inner').boundingBox();
  expect(row.height).toBeLessThanOrEqual(60);
  await expect(page.locator('[data-board-title]')).toHaveText(
    'Next train 08:20'
  );
  await accessible(page, 'header in Victoria');

  // Switching here redraws the page in the new region, without reloading.
  await page.evaluate(() => (window.__stillHere = true));
  await region.selectOption('seq');
  await expect(region.locator('option:checked')).toHaveText('SE Queensland');
  await expect(page.getByRole('combobox', { name: 'From' })).toHaveValue('');
  await page.getByRole('combobox', { name: 'From' }).fill('Ips');
  await expect(
    page.getByRole('option', { name: 'Ipswich', exact: true })
  ).toBeVisible();
  expect(await page.evaluate(() => window.__stillHere)).toBe(true);
  await expect(page).toHaveTitle('Arrivals');

  // The menu slides out: Settings, Help, App security. Escape closes it and
  // puts you back on the button.
  await menu.click();
  const drawer = page.getByRole('dialog', { name: 'Menu' });
  await expect(drawer).toBeVisible();
  await expect(menu).toHaveAttribute('aria-expanded', 'true');
  await expect(drawer.getByRole('link')).toHaveText([
    'Settings',
    'Help',
    'App security',
  ]);
  await accessible(page, 'menu open');
  await page.keyboard.press('Escape');
  await expect(drawer).toBeHidden();
  await expect(menu).toBeFocused();

  // Settings shows the same region, and can still change it.
  await menu.click();
  await drawer.getByRole('link', { name: 'Settings' }).click();
  await expect(drawer).toBeHidden();
  await expect(
    page.getByRole('main').getByRole('combobox', { name: 'Trains in' })
  ).toHaveValue('seq');
  await page
    .getByRole('main')
    .getByRole('combobox', { name: 'Trains in' })
    .selectOption('perth');
  await expect(region).toHaveValue('perth');
  await accessible(page, 'settings after switching');
});
