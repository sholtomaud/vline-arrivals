import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// V/Line Southern Cross - Wendouree every 20 minutes; tram 96 from Acland
// St/Carlisle St, St Kilda to Southern Cross every 10 minutes.
const every = (first, gap, n) =>
  Array.from({ length: n }, (_, i) => first + gap * i);
const table = (names, hops, starts, mode = 'TRAIN') => ({
  direction: null,
  dayLabel: 'Every day',
  days: { weekdays: [0, 1, 2, 3, 4, 5, 6], publicHolidays: false, dates: [] },
  stations: names,
  services: starts.map((start) => ({
    mode,
    note: null,
    stops: names.map((_, k) => [k, start + hops[k], start + hops[k], '']),
  })),
});
const STOP = 'Station St/Main Rd, Ringwood';
const VLINE = ['Ringwood', 'Southern Cross', 'Ballarat', 'Wendouree'];
const BUS = [STOP, 'Ringwood'];
const vline = {
  id: 'gtfs-1-RW',
  title: 'Ringwood test line',
  tables: [table(VLINE, [0, 30, 100, 109], every(5 * 60, 20, 54))],
};
const bus = {
  id: 'gtfs-4-901',
  title: 'Frankston - Melbourne Airport (bus)',
  tables: [table(BUS, [0, 6], every(5 * 60 + 2, 15, 70), 'BUS')],
};
const entry = (t, stations, section, extra = {}) => ({
  id: t.id,
  title: t.title,
  url: '',
  source: 'gtfs',
  temporary: false,
  validFrom: null,
  validTo: null,
  sha256: t.id,
  stations,
  sections: [section],
  ...extra,
});
// Buses aren't in the index: their own list, packs/bus.json, has them.
const index = {
  hash: 'bus-test',
  timetables: [entry(vline, VLINE, 'Train')],
  packs: {
    bus: {
      routes: 1,
      bytes: 30_000,
      catalogue: 'list-1',
      catalogueBytes: 420_000,
    },
  },
};
const busList = {
  stops: ['Ringwood', STOP],
  timetables: [{ ...entry(bus, [], 'Bus', { pack: 'bus' }), stations: [1, 0] }],
};
const at = (hhmm) => new Date(`2026-12-07T${hhmm}:00+11:00`);

test.use({ serviceWorkers: 'block' });

async function serve(page) {
  const asked = [];
  await page.route('**/data/index.json', (r) => r.fulfill({ json: index }));
  await page.route('**/data/packs/bus.json', (r) => {
    asked.push('list');
    r.fulfill({ json: busList });
  });
  await page.route('**/data/timetables/*.json', (r) => {
    const id = r.request().url().split('/').pop().replace('.json', '');
    asked.push(id);
    r.fulfill({ json: id === bus.id ? bus : vline });
  });
  return asked;
}

async function accessible(page, state) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(violations, `${state}: ${JSON.stringify(violations)}`).toEqual([]);
}

test('buses are off until turned on, and then only the lines trips use', async ({
  page,
}) => {
  const asked = await serve(page);
  await page.clock.setFixedTime(at('16:50'));
  await page.goto('./');
  await expect(page.locator('.dep').first()).toBeVisible();
  // Off by default: not even the list of bus stops is downloaded.
  expect(asked).toEqual(['gtfs-1-RW']);

  await page.goto('./settings');
  const buses = page.getByRole('group', { name: 'Buses (Victoria)' });
  await expect(buses.getByRole('radio', { name: 'Off' })).toBeChecked();
  await expect(buses.getByRole('radio', { name: /All lines/ })).toHaveCount(0);
  await expect(buses).toContainText(
    'Turning them on downloads the list of stops (about 0.4 MB).'
  );
  await accessible(page, 'Settings with buses');
  await buses
    .getByRole('radio', { name: 'Only the lines my trips use' })
    .check();

  await page.goto('./');
  await expect.poll(() => asked).toContain('list');
  const from = page.getByRole('combobox', { name: 'From' });
  await from.fill('Station St');
  await expect(page.getByRole('group', { name: 'Bus stops' })).toContainText(
    STOP
  );
  await page.getByRole('option', { name: STOP, exact: true }).click();
  await expect(page.locator('[data-commute-note]')).toHaveText(
    `Added the bus line for ${STOP}.`
  );
  await expect.poll(() => asked).toContain('gtfs-4-901');
  await expect(page.locator('[data-board-title]')).toHaveText(/^Next bus /);
  await accessible(page, 'Bus trip');
});
