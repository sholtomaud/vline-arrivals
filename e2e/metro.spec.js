import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// V/Line Southern Cross - Wendouree every 20 minutes; Metro Werribee - Flinders
// Street every 10 minutes, through Footscray and Southern Cross.
const every = (first, gap, n) =>
  Array.from({ length: n }, (_, i) => first + gap * i);
const table = (names, hops, starts, flags = []) => ({
  direction: null,
  dayLabel: 'Every day',
  days: { weekdays: [0, 1, 2, 3, 4, 5, 6], publicHolidays: false, dates: [] },
  stations: names,
  services: starts.map((start) => ({
    mode: 'TRAIN',
    note: null,
    stops: names.map((_, k) => [
      k,
      start + hops[k],
      start + hops[k],
      flags[k] ?? '',
    ]),
  })),
});
const VLINE = ['Southern Cross', 'Footscray', 'Ballarat', 'Wendouree'];
const METRO = ['Werribee', 'Footscray', 'Southern Cross', 'Flinders Street'];
const vline = {
  id: 'gtfs-1-BAL',
  title: 'Ballarat',
  tables: [table(VLINE, [0, 8, 76, 85], every(5 * 60, 20, 54))],
};
const metro = {
  id: 'gtfs-2-WER',
  title: 'Werribee (Metro)',
  tables: [table(METRO, [0, 17, 24, 28], every(5 * 60 + 2, 10, 110))],
};
const frankston = {
  id: 'gtfs-2-FKN',
  title: 'Frankston (Metro)',
  tables: [
    table(['Frankston', 'Flinders Street'], [0, 60], every(6 * 60, 10, 60)),
  ],
};
const entry = (t, stations, extra = {}) => ({
  id: t.id,
  title: t.title,
  url: '',
  source: 'gtfs',
  temporary: false,
  validFrom: null,
  validTo: null,
  sha256: t.id,
  stations,
  sections: [extra.pack ? 'Metro' : 'Train'],
  ...extra,
});
const index = {
  hash: 'metro-test',
  timetables: [entry(vline, VLINE), entry(metro, METRO, { pack: 'metro' })],
  packs: { metro: { routes: 1, bytes: 4_200_000 } },
};
const at = (hhmm) => new Date(`2026-12-07T${hhmm}:00+11:00`);

test.use({ serviceWorkers: 'block' });

async function serve(page) {
  const asked = [];
  await page.route('**/data/index.json', (r) => r.fulfill({ json: index }));
  await page.route('**/data/timetables/*.json', (r) => {
    const id = r.request().url().split('/').pop().replace('.json', '');
    asked.push(id);
    r.fulfill({
      json: { [metro.id]: metro, [frankston.id]: frankston }[id] ?? vline,
    });
  });
  return asked;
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

test('Metro for the first mile: downloaded only when a trip needs it', async ({
  page,
}) => {
  const asked = await serve(page);
  await page.clock.setFixedTime(at('16:50'));
  await page.goto('./');
  await expect(page.locator('.dep').first()).toBeVisible();
  expect(asked).toEqual(['gtfs-1-BAL']);

  // Metro stations are offered all the same, in their own group.
  const from = page.getByRole('combobox', { name: 'From' });
  await from.fill('Werr');
  const option = page.getByRole('option', { name: 'Werribee', exact: true });
  await expect(option).toBeVisible();
  await expect(
    page.getByRole('group', { name: 'Metro train stations' })
  ).toContainText('Werribee');
  await option.click();

  // Picking it brings Metro in, and says so.
  await expect(page.locator('[data-commute-note]')).toHaveText(
    'Added the Metro line for Werribee.'
  );
  await expect.poll(() => asked).toContain('gtfs-2-WER');
  // The 17:02 from Werribee reaches Footscray at 17:19 for the 17:28: Wendouree
  // 18:45, the same as leaving at 16:52, so it's the one to catch.
  await expect(page.locator('[data-board-title]')).toHaveText(
    'Next train 17:02'
  );
  await expect(page.locator('[data-eta]')).toHaveText('18:45');
  await expect(page.locator('[data-legs]')).toContainText(
    'change at Footscray for the 17:28 train'
  );
  await expect(page.locator('[data-line] .line-label')).toHaveText([
    'Footscray',
  ]);
  await accessible(page, 'Metro trip');

  // Settings: just the lines your trips use, or all of them (with the size), or off.
  await page.goto('./settings');
  const metroChoice = page.getByRole('group', {
    name: 'Metro trains (Melbourne)',
  });
  await expect(
    metroChoice.getByRole('radio', { name: 'Only the lines my trips use' })
  ).toBeChecked();
  await expect(
    metroChoice.getByRole('radio', { name: 'All lines (about 4.2 MB)' })
  ).not.toBeChecked();
  await accessible(page, 'Settings with Metro');
  await metroChoice.getByRole('radio', { name: 'Off' }).check();
  await page.goto('./');
  await expect(page.locator('[data-commute-note]')).toHaveText(
    'Werribee needs Metro trains, which are turned off in Settings.'
  );
});

test('only the lines a trip uses; Settings can download them all', async ({
  page,
}) => {
  const asked = await serve(page);
  index.timetables.push(
    entry(frankston, ['Frankston', 'Flinders Street'], { pack: 'metro' })
  );
  await page.clock.setFixedTime(at('16:50'));
  await page.goto('./');
  await page.getByRole('combobox', { name: 'From' }).fill('Werribee');
  await page.getByRole('option', { name: 'Werribee', exact: true }).click();
  await expect.poll(() => asked).toContain('gtfs-2-WER');
  expect(asked).not.toContain('gtfs-2-FKN');

  await page.goto('./settings');
  await page
    .getByRole('group', { name: 'Metro trains (Melbourne)' })
    .getByRole('radio', { name: /All lines/ })
    .check();
  await page.goto('./');
  await expect.poll(() => asked).toContain('gtfs-2-FKN');
  index.timetables.pop();
});
