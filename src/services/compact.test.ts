import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { expandRoute, routeTables } from './compact.ts';

// Written by scraper/tests/make_compact_fixture.py from scraper/compact.py.
const cases: { plain: { tables: unknown[] }; compact: unknown }[] = JSON.parse(
  readFileSync(
    new URL('./fixtures/compact-fixture.json', import.meta.url),
    'utf8'
  )
);

test('a compact file expands to exactly the plain one', () => {
  assert.ok(cases.length >= 4);
  for (const c of cases) assert.deepEqual(expandRoute(c.compact), c.plain);
});

test('a pattern is shifted to each service start; dates come from the run', () => {
  const [table] = expandRoute({
    id: 'x',
    title: 'x',
    format: 2,
    tables: [
      {
        direction: null,
        dayLabel: 'GTFS calendar',
        days: { weekdays: [0], publicHolidays: false, dates: [] },
        stations: ['A', 'B'],
        calendars: { W: { from: '2026-12-30', on: '1011' }, X: [] },
        patterns: [
          [
            [0, 0, 0, '', '2'],
            [1, 9, 10, 'd'],
          ],
        ],
        kinds: [['TRAM', null]],
        services: [
          [0, 300, 'W', 0],
          [0, 312, 'X', 0],
        ],
      },
    ],
  }).tables;
  assert.deepEqual(table.calendars, {
    W: ['2026-12-30', '2027-01-01', '2027-01-02'],
    X: [],
  });
  assert.deepEqual(
    table.services.map((s) => s.stops),
    [
      [
        [0, 300, 300, '', '2'],
        [1, 309, 310, 'd'],
      ],
      [
        [0, 312, 312, '', '2'],
        [1, 321, 322, 'd'],
      ],
    ]
  );
  assert.equal(table.services[0].mode, 'TRAM');
});

test('plain files are read as they are', () => {
  const plain = cases[0].plain;
  assert.equal(routeTables(plain), plain.tables);
  assert.deepEqual(routeTables(cases[0].compact), plain.tables);
});
