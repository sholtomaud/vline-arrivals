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

test('the journey line: stops on the way are folded under their ride', async ({
  page,
}) => {
  await serveLine(page);
  await page.clock.setFixedTime(at('2026-12-04', '11:50'));
  await page.goto('./');
  const trip = page.getByRole('list', { name: 'Your trip' });
  await expect(trip).toBeVisible();
  const ride = trip.locator('.line-more summary');
  await expect(ride).toHaveText('Train, 3 stops');
  await expect(trip.getByText('Bacchus Marsh')).toBeHidden();
  await ride.focus();
  await page.keyboard.press('Enter');
  await expect(trip.getByText('Bacchus Marsh')).toBeVisible();
  // Each ride's line is drawn in its mode's colour.
  await expect(trip.locator('.line-rail--leg')).toHaveCSS(
    'background-color',
    'rgb(255, 255, 255)'
  );
  await accessible(page, 'journey line, opened');
});

test('location refused: the message says where the setting is', async ({
  page,
}) => {
  // No permission granted: the browser refuses, as with "Deny" in Safari.
  await page.goto('./settings');
  await page.getByRole('button', { name: 'Use my location' }).click();
  await expect(page.locator('[data-locate-status]')).toContainText(
    'Location is turned off for this site.'
  );
  await expect(page.locator('[data-locate-status]')).toContainText(
    'Or choose your region from the list.'
  );
});
