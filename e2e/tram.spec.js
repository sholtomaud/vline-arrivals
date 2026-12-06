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
const ACLAND = 'Acland St/Carlisle St, St Kilda';
const VLINE = ['Southern Cross', 'Footscray', 'Ballarat', 'Wendouree'];
const TRAM = [ACLAND, 'Southern Cross'];
const vline = {
  id: 'gtfs-1-BAL',
  title: 'Ballarat',
  tables: [table(VLINE, [0, 8, 76, 85], every(5 * 60, 20, 54))],
};
const tram = {
  id: 'gtfs-3-96',
  title: 'St Kilda Beach - East Brunswick (tram)',
  tables: [table(TRAM, [0, 20], every(5 * 60 + 3, 10, 110), 'TRAM')],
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
const index = {
  hash: 'tram-test',
  timetables: [
    entry(vline, VLINE, 'Train'),
    entry(tram, TRAM, 'Tram', { pack: 'tram' }),
  ],
  packs: { tram: { routes: 1, bytes: 1_500_000 } },
};
// Brisbane: trains, plus ferries as a pack.
const SEQ = ['Ipswich', 'Roma Street'];
const seq = {
  id: 'gtfs-seq-IPRS',
  title: 'Ipswich - Roma Street',
  tables: [table(SEQ, [0, 48], every(5 * 60, 15, 70))],
};
const seqIndex = {
  hash: 'seq-ferry-test',
  region: 'seq',
  timetables: [entry(seq, SEQ, 'Train')],
  packs: { ferry: { routes: 3, bytes: 300_000 } },
};
const at = (hhmm) => new Date(`2026-12-07T${hhmm}:00+11:00`);

test.use({ serviceWorkers: 'block' });

async function serve(page) {
  const asked = [];
  await page.route('**/data/index.json', (r) => r.fulfill({ json: index }));
  await page.route('**/data/timetables/*.json', (r) => {
    const id = r.request().url().split('/').pop().replace('.json', '');
    asked.push(id);
    r.fulfill({ json: id === tram.id ? tram : vline });
  });
  await page.route('**/data/regions/seq/index.json', (r) =>
    r.fulfill({ json: seqIndex })
  );
  await page.route('**/data/regions/seq/timetables/*.json', (r) =>
    r.fulfill({ json: seq })
  );
  return asked;
}

async function accessible(page, state) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(violations, `${state}: ${JSON.stringify(violations)}`).toEqual([]);
}

test('trams for the first mile: a tram stop brings in its line', async ({
  page,
}) => {
  const asked = await serve(page);
  await page.clock.setFixedTime(at('16:50'));
  await page.goto('./');
  await expect(page.locator('.dep').first()).toBeVisible();
  expect(asked).toEqual(['gtfs-1-BAL']);

  // Tram stops are offered in their own group, by the corner they're on.
  const from = page.getByRole('combobox', { name: 'From' });
  await from.fill('Acland');
  const option = page.getByRole('option', { name: ACLAND, exact: true });
  await expect(page.getByRole('group', { name: 'Tram stops' })).toContainText(
    ACLAND
  );
  await option.click();

  await expect(page.locator('[data-commute-note]')).toHaveText(
    `Added the tram line for ${ACLAND}.`
  );
  await expect.poll(() => asked).toContain('gtfs-3-96');
  // The 16:53 tram reaches Southern Cross at 17:13 for the 17:20 train.
  await expect(page.locator('[data-board-title]')).toHaveText(
    'Next tram 16:53'
  );
  await expect(page.locator('[data-legs]')).toContainText(
    'change at Southern Cross for the 17:20 train'
  );
  await accessible(page, 'Tram trip');

  // Settings has a group for trams, with the same three choices as Metro.
  await page.goto('./settings');
  const trams = page.getByRole('group', { name: 'Trams (Melbourne)' });
  await expect(
    trams.getByRole('radio', { name: 'Only the lines my trips use' })
  ).toBeChecked();
  await expect(
    trams.getByRole('radio', { name: 'All lines (about 1.5 MB)' })
  ).toBeVisible();
  await trams.getByRole('radio', { name: 'Off' }).check();
  await page.goto('./');
  await expect(page.locator('[data-commute-note]')).toHaveText(
    `${ACLAND} needs trams, which are turned off in Settings.`
  );
});

test("Settings shows each region's own packs", async ({ page }) => {
  await serve(page);
  await page.clock.setFixedTime(at('16:50'));
  await page.goto('./settings');
  await expect(
    page.getByRole('group', { name: 'Metro trains (Melbourne)' })
  ).toBeVisible();
  await expect(
    page.getByRole('group', { name: 'Trams (Melbourne)' })
  ).toBeVisible();

  await page.getByRole('combobox', { name: 'Trains in' }).selectOption('seq');
  const ferries = page.getByRole('group', { name: 'Ferries (Brisbane)' });
  await expect(ferries).toBeVisible();
  await expect(
    page.getByRole('group', { name: 'Metro trains (Melbourne)' })
  ).toHaveCount(0);
  // The size is known once Brisbane's timetables have been fetched.
  await page.goto('./');
  await expect(page.getByText(/1 timetable on this phone/)).toBeVisible();
  await page.goto('./settings');
  await expect(
    ferries.getByRole('radio', { name: 'All lines (about 0.3 MB)' })
  ).toBeVisible();
  await accessible(page, 'Settings in Brisbane');
});
