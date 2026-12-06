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
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(violations, `${state}: ${JSON.stringify(violations)}`).toEqual([]);
}

test('stops on the way stay folded, even on board, until you open them', async ({
  page,
}) => {
  await serveLine(page);
  await page.clock.install({ time: at('2026-12-04', '11:50') });
  await page.goto('./');
  const trip = page.getByRole('list', { name: 'Your trip' });
  const ride = trip.locator('.line-more');
  await expect(ride).not.toHaveAttribute('open');

  // On the train: still folded, with the train drawn on its leg.
  await page.locator('.dep', { hasText: '12:00' }).first().click();
  await page.getByRole('button', { name: "I'm on the 12:00" }).click();
  await page.clock.runFor(5 * 60_000);
  await expect(trip.locator('.line-train')).toHaveCount(1);
  await expect(ride).not.toHaveAttribute('open');

  // Opened, it stays open as the board redraws minute by minute.
  await trip.locator('.line-more summary').click();
  await expect(ride).toHaveAttribute('open');
  await page.clock.runFor(3 * 60_000);
  await expect(trip.locator('.line-more')).toHaveAttribute('open');
  await expect(trip.getByText('Bacchus Marsh')).toBeVisible();
  await accessible(page, 'on board, a leg opened');
});
