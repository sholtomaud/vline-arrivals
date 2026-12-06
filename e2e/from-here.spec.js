import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// Footscray to Ballarat every 20 minutes from 07:00 (70 minutes), with the
// stations' positions, as GTFS timetables have them.
const every = (first, gap, n) =>
  Array.from({ length: n }, (_, i) => first + gap * i);
const STATIONS = ['Footscray', 'Ballarat'];
const route = {
  id: 'gtfs-1-BAL',
  title: 'Ballarat',
  tables: [
    {
      direction: null,
      dayLabel: 'Every day',
      days: {
        weekdays: [0, 1, 2, 3, 4, 5, 6],
        publicHolidays: false,
        dates: [],
      },
      stations: STATIONS,
      coords: [
        [-37.8014, 144.9031],
        [-37.5587, 143.8597],
      ],
      services: every(420, 20, 40).map((s) => ({
        mode: 'TRAIN',
        note: null,
        stops: [
          [0, s, s, ''],
          [1, s + 70, s + 70, ''],
        ],
      })),
    },
  ],
};
const index = {
  hash: 'from-here',
  timetables: [
    {
      id: route.id,
      title: route.title,
      url: '',
      source: 'gtfs',
      temporary: false,
      validFrom: null,
      validTo: null,
      sha256: route.id,
      stations: STATIONS,
      sections: ['Train'],
    },
  ],
};
// 300 m east of Footscray station: a 6 minute walk.
const NEAR_FOOTSCRAY = { latitude: -37.8014, longitude: 144.9065 };
const at = (hhmm) => new Date(`2026-12-07T${hhmm}:00+11:00`);

test.use({ serviceWorkers: 'block' });

async function serve(page) {
  await page.route('**/data/index.json', (r) => r.fulfill({ json: index }));
  await page.route('**/data/timetables/*.json', (r) =>
    r.fulfill({ json: route })
  );
}

async function accessible(page, state) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(violations, `${state}: ${JSON.stringify(violations)}`).toEqual([]);
}

async function chooseHere(page, to) {
  const from = page.getByRole('combobox', { name: 'From' });
  await from.fill('');
  await from.focus();
  await expect(page.getByRole('group', { name: 'Near you' })).toBeVisible();
  await page.getByRole('option', { name: 'Your location' }).click();
  const dest = page.getByRole('combobox', { name: 'To' });
  await dest.fill(to);
  await page.getByRole('option', { name: to, exact: true }).click();
}

test('from your location: the walk to the station, then the train, with its ETA', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation(NEAR_FOOTSCRAY);
  await serve(page);
  await page.clock.setFixedTime(at('08:00'));
  await page.goto('./');
  await expect(page.getByRole('combobox', { name: 'From' })).toBeVisible();

  await chooseHere(page, 'Ballarat');
  await expect(page.locator('[data-here-note]')).toHaveText(
    'From your location: walking to Footscray (6 min).'
  );
  // The 08:00 leaves before you could walk there: the 08:20 is next.
  await expect(page.locator('[data-board-title]')).toHaveText(
    'Next train 08:20'
  );
  await expect(page.locator('[data-eta]')).toHaveText('09:30');
  const trip = page.getByRole('list', { name: 'Your trip' });
  await expect(trip.locator('.line-end').first()).toHaveText('Your location');
  await expect(trip).toContainText('Walk 6 min, 300 m');
  await expect(trip.locator('.line-label').first()).toHaveText('Footscray');
  const row = page.locator('.dep', { hasText: '08:20' }).first();
  await expect(row).toContainText('walk 6 min to Footscray');
  await expect(row).toContainText('leave in 14 min');
  await accessible(page, 'from your location');

  // As a favourite: it plans from wherever you are when you open it.
  const favs = page.getByRole('group', { name: 'Favourite trips' });
  await favs.getByRole('button', { name: 'Favourite' }).click();
  await expect(
    favs.getByRole('button', { name: 'Your location to Ballarat' })
  ).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(page.getByRole('combobox', { name: 'From' })).toHaveValue(
    'Your location'
  );
  await expect(page.locator('[data-board-title]')).toHaveText(
    'Next train 08:20'
  );
});

test('nothing in walking reach: the nearest station, and planning from it', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['geolocation']);
  // 30 km west of Footscray.
  await context.setGeolocation({ latitude: -37.8, longitude: 144.56 });
  await serve(page);
  await page.clock.setFixedTime(at('08:00'));
  await page.goto('./');
  await expect(page.getByRole('combobox', { name: 'From' })).toBeVisible();
  await chooseHere(page, 'Ballarat');
  const note = page.locator('[data-here-note]');
  await expect(note).toContainText(
    'No stop within a 17 minute walk. The nearest is Footscray, 30.1 km away.'
  );
  await note.getByRole('button', { name: 'Plan from Footscray' }).click();
  await expect(page.getByRole('combobox', { name: 'From' })).toHaveValue(
    'Footscray'
  );
  await expect(page.locator('[data-board-title]')).toHaveText(
    'Next train 08:00'
  );
});

test('location refused: where to turn it on, and nothing asked before the tap', async ({
  page,
}) => {
  await serve(page);
  await page.clock.setFixedTime(at('08:00'));
  await page.goto('./');
  await expect(page.getByRole('combobox', { name: 'From' })).toBeVisible();
  await expect(page.locator('[data-here-note]')).toBeHidden();
  await chooseHere(page, 'Ballarat');
  await expect(page.locator('[data-here-note]')).toContainText(
    'Location is turned off for this site.'
  );
});
