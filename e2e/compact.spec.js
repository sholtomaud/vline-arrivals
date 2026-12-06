import { test, expect } from '@playwright/test';

// The index points at a compact copy (format 2, timetables-v2/): the phone
// downloads only that, and the board reads it like any other timetable.
const STATIONS = ['Southern Cross', 'Footscray', 'Ballarat', 'Wendouree'];
const compact = {
  id: 'gtfs-1-BAL',
  title: 'Ballarat',
  format: 2,
  tables: [
    {
      direction: { from: 'Southern Cross', to: 'Wendouree', via: null },
      dayLabel: 'GTFS calendar',
      days: {
        weekdays: [0, 1, 2, 3, 4, 5, 6],
        publicHolidays: false,
        dates: [],
      },
      stations: STATIONS,
      coords: [null, null, null, null],
      calendars: { D: { from: '2026-12-01', on: '1'.repeat(40) } },
      patterns: [
        [
          [0, 0, 0, ''],
          [1, 8, 8, ''],
          [2, 76, 76, ''],
          [3, 85, 85, ''],
        ],
      ],
      kinds: [['TRAIN', null]],
      // Every 20 minutes from 05:00.
      services: Array.from({ length: 54 }, (_, i) => [0, 300 + 20 * i, 'D', 0]),
    },
  ],
};
const index = {
  hash: 'compact-test',
  timetables: [
    {
      id: 'gtfs-1-BAL',
      title: 'Ballarat',
      url: '',
      source: 'gtfs',
      temporary: false,
      validFrom: null,
      validTo: null,
      sha256: 'plain-sha',
      compact: 'compact-sha',
      stations: STATIONS,
      sections: ['Train'],
    },
  ],
};

test.use({ serviceWorkers: 'block' });

test('a phone downloads the compact timetable, not the plain one', async ({
  page,
}) => {
  const plain = [];
  const small = [];
  await page.route('**/data/index.json', (r) => r.fulfill({ json: index }));
  await page.route('**/data/timetables/*.json', (r) => {
    plain.push(r.request().url());
    r.fulfill({ status: 404 });
  });
  await page.route('**/data/timetables-v2/*.json', (r) => {
    small.push(r.request().url());
    r.fulfill({ json: compact });
  });
  await page.clock.setFixedTime(new Date('2026-12-07T16:50:00+11:00'));
  await page.goto('./');
  // Times come from the shared pattern shifted to each start: 17:00 gets in at 18:25.
  const next = page.locator('.dep').filter({ hasText: 'Depart 17:00' });
  await expect(next).toContainText('Arrive 18:25');
  expect(small).toHaveLength(1);
  expect(plain).toEqual([]);
});
