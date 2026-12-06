import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// A train into Roma Street (08:00 to 08:05), and buses from the busway stop
// about 130 m away (08:07, 08:10) to Kelvin Grove.
const table = (stations, coords, mode, runs) => ({
  direction: null,
  dayLabel: 'GTFS calendar',
  days: { weekdays: [0, 1, 2, 3, 4, 5, 6], publicHolidays: false, dates: [] },
  stations,
  coords,
  calendars: { D: ['2026-12-07'] },
  services: runs.map((times) => ({
    mode,
    note: null,
    cal: 'D',
    stops: times.map((t, k) => [k, t, t, '']),
  })),
});
const train = {
  id: 'gtfs-seq-train',
  title: 'Central - Roma Street',
  tables: [
    table(
      ['Central', 'Roma Street'],
      [
        [-27.466, 153.0257],
        [-27.4655, 153.019],
      ],
      'TRAIN',
      [[480, 485]]
    ),
  ],
};
const bus = {
  id: 'gtfs-seq-bus',
  title: '61 Kelvin Grove',
  tables: [
    table(
      ['Roma Street Busway', 'Kelvin Grove'],
      [
        [-27.4648, 153.0201],
        [-27.452, 153.012],
      ],
      'BUS',
      [
        [487, 499],
        [490, 502],
      ]
    ),
  ],
};
const entry = (t, sections) => ({
  id: t.id,
  title: t.title,
  url: '',
  source: 'gtfs',
  temporary: false,
  validFrom: null,
  validTo: null,
  sha256: t.id,
  stations: t.tables[0].stations,
  sections,
});

test.use({ serviceWorkers: 'block', timezoneId: 'Australia/Brisbane' });

test('a journey with a short walk between two stops', async ({ page }) => {
  await page.route('**/data/regions/seq/index.json', (r) =>
    r.fulfill({
      json: {
        hash: 'mm',
        timetables: [entry(train, ['Train']), entry(bus, ['Bus'])],
      },
    })
  );
  await page.route('**/data/regions/seq/timetables/*.json', (r) =>
    r.fulfill({ json: r.request().url().includes('bus') ? bus : train })
  );
  await page.addInitScript(() =>
    localStorage.setItem(
      'vline-arrivals:settings',
      JSON.stringify({
        region: 'seq',
        regionConfirmed: true,
        from: 'Central',
        home: 'Kelvin Grove',
      })
    )
  );
  await page.clock.setFixedTime(new Date('2026-12-07T07:50:00+10:00'));
  await page.goto('./');
  await expect(page.locator('[data-eta]')).toHaveText('08:22');
  await expect(page.locator('[data-legs]')).toContainText(
    'walk 4 min from Roma Street to Roma Street Busway for the 08:10 bus'
  );
  const line = page.locator('[data-line]');
  await expect(line.locator('.line-seg--walk')).toHaveCount(1);
  await expect(line.locator('.line-seg--bus')).toHaveCount(1);
  await expect(line.locator('.line-label')).toHaveText([
    'Roma Street',
    'Roma Street Busway',
  ]);
  // A train, a walk and a bus, drawn in that order.
  await expect(line.locator('.line-modes svg')).toHaveCount(3);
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
  expect(violations.map((v) => v.id)).toEqual([]);
});
