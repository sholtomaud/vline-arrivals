import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// The planning line: a service every 20 minutes all day, both ways.
const STATIONS = [
  'Southern Cross',
  'Footscray',
  'Bacchus Marsh',
  'Ballarat',
  'Wendouree',
];
const HOPS = [0, 8, 38, 76, 85];
const table = (names, hops) => ({
  direction: null,
  dayLabel: 'Every day',
  days: { weekdays: [0, 1, 2, 3, 4, 5, 6], publicHolidays: false, dates: [] },
  stations: names,
  services: Array.from({ length: 54 }, (_, i) => 5 * 60 + 20 * i).map(
    (start) => ({
      mode: 'TRAIN',
      note: null,
      stops: names.map((_, k) => [k, start + hops[k], start + hops[k], '']),
    })
  ),
});
const line = {
  id: 'line',
  title: 'Ballarat line',
  tables: [table(STATIONS, HOPS), table([...STATIONS].reverse(), HOPS)],
};
const lineIndex = {
  hash: 'line',
  timetables: [
    {
      id: 'line',
      title: line.title,
      url: '',
      temporary: false,
      validFrom: null,
      validTo: null,
      sha256: 'l',
      stations: STATIONS,
    },
  ],
};
const at = (date, hhmm) => new Date(`${date}T${hhmm}:00+11:00`);
test.use({ serviceWorkers: 'block' });

async function serveLine(page) {
  await page.route('**/data/index.json', (r) => r.fulfill({ json: lineIndex }));
  await page.route('**/data/timetables/line.json', (r) =>
    r.fulfill({ json: line })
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

test('favourites: save up to three, switch with one tap, open on the default', async ({
  page,
  context,
}) => {
  await serveLine(page);
  await page.clock.setFixedTime(at('2026-12-04', '12:05'));
  await page.goto('./');
  const favs = page.getByRole('group', { name: 'Favourite trips' });
  const save = favs.getByRole('button', { name: 'Favourite' });
  await expect(save).toHaveAttribute('aria-pressed', 'false');
  await save.click();
  await expect(save).toHaveAttribute('aria-pressed', 'true');
  await expect(
    favs.getByRole('button', { name: 'Southern Cross to Wendouree' })
  ).toHaveAttribute('aria-pressed', 'true');
  await accessible(page, 'one favourite');

  await page.getByRole('button', { name: 'Swap From and To' }).click();
  await expect(save).toHaveAttribute('aria-pressed', 'false');
  await save.click();
  const fromPicker = page.getByRole('combobox', { name: 'From' });
  const toPicker = page.getByRole('combobox', { name: 'To' });
  for (const [from, to] of [
    ['Ballarat', 'Footscray'],
    ['Bacchus Marsh', 'Ballarat'],
  ]) {
    await fromPicker.fill(from);
    await page.getByRole('option', { name: from, exact: true }).click();
    await toPicker.fill(to);
    await page.getByRole('option', { name: to, exact: true }).click();
    await save.click();
  }
  // The fourth is refused, with what to do instead.
  await expect(page.locator('[data-commute-note]')).toHaveText(
    'You can keep 3 favourite trips. Remove one in Settings to save this one.'
  );
  await expect(save).toHaveAttribute('aria-pressed', 'false');
  await expect(favs.locator('.fav')).toHaveCount(3);

  // One tap switches trip.
  await favs
    .getByRole('button', { name: 'Southern Cross to Wendouree' })
    .click();
  await expect(fromPicker).toHaveValue('Southern Cross');
  await expect(toPicker).toHaveValue('Wendouree');
  await expect(page.locator('[data-dep-title]')).toHaveText(
    'Departures to Wendouree'
  );

  // Settings: open on Wendouree to Southern Cross; remove Ballarat to Footscray.
  await page.goto('./settings');
  const opening = page.getByRole('group', { name: 'Open the app on' });
  await expect(
    opening.getByRole('radio', { name: 'Your usual trip for the time of day' })
  ).toBeChecked();
  await opening
    .getByRole('radio', { name: 'Wendouree to Southern Cross' })
    .check();
  await page
    .getByRole('button', { name: 'Remove Ballarat to Footscray' })
    .click();
  await expect(opening.getByRole('radio')).toHaveCount(3);
  await expect(
    opening.getByRole('radio', { name: 'Wendouree to Southern Cross' })
  ).toBeChecked();
  await accessible(page, 'settings with favourites');

  // Next time it opens on the default, whatever trip was last shown.
  await page.goto('./');
  await expect(fromPicker).toHaveValue('Wendouree');
  await expect(toPicker).toHaveValue('Southern Cross');
  await expect(favs.locator('.fav')).toHaveCount(2);
  void context;
});

test('the board: eta, a countdown to the second, and the trip on a line', async ({
  page,
}) => {
  await serveLine(page);
  await page.clock.install({ time: new Date('2026-12-04T12:05:30+11:00') });
  await page.goto('./');
  // The 12:20 gets to Wendouree at 13:45: 1 h 39 min 30 s away.
  await expect(page.locator('[data-board] .board-time')).toHaveText(
    /^\s*eta\s*Arriving 13:45\s*$/
  );
  await expect(page.locator('[data-eta]')).toHaveText('13:45');
  await expect(page.locator('[data-board] .board-where')).toHaveText(
    /at Wendouree in 1 h 39 min 30 s/
  );
  await page.clock.runFor(4000);
  await expect(page.locator('[data-board] .board-where')).toHaveText(
    /at Wendouree in 1 h 39 min 26 s/
  );
  const line = page.locator('[data-line]');
  await expect(line.locator('.line-stop')).toHaveCount(5);
  await expect(line.locator('.line-end')).toHaveText([
    'Southern Cross',
    'Wendouree',
  ]);
  await expect(line.locator('.line-caption')).toHaveText(
    'Southern Cross to Wendouree: Direct, 3 stops on the way'
  );
  await expect(line.locator('.line-train')).toHaveCount(0);

  // On it: the train is drawn where the timetable has it.
  await page.locator('.dep', { hasText: '12:00' }).first().click();
  await page.getByRole('button', { name: "I'm on the 12:00" }).click();
  await expect(line.locator('.line-caption')).toHaveText(
    /Next stop Footscray, about 12:08$/
  );
  await expect(line.locator('.line-train')).toHaveCount(1);
  await accessible(page, 'on the train, by the timetable');
});
