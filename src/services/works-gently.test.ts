import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { Clock, Timetable } from './eta-service.ts';
import { worksAhead, worksAheadGently } from './commute.ts';

// The GTFS fixture's works week (30 Nov - 4 Dec 2026), as in commute.test.ts.
const routes = JSON.parse(
  readFileSync(new URL('./fixtures/gtfs-fixture.json', import.meta.url), 'utf8')
).routes as {
  id: string;
  title: string;
  stations: string[];
  tables: Timetable['tables'];
}[];
const gtfs: Timetable[] = routes.map((r) => ({
  entry: {
    id: r.id,
    title: r.title,
    url: '',
    temporary: false,
    validFrom: '2026-11-25',
    validTo: '2027-01-30',
    sha256: r.id,
    stations: r.stations,
    source: 'gtfs',
  },
  tables: r.tables,
}));
const start: Clock = { date: '2026-11-29', weekday: 6, minutes: 9 * 60 };

test('one day at a time, letting the page breathe between days', async () => {
  let breaths = 0;
  const gently = await worksAheadGently(
    gtfs,
    'Southern Cross',
    'Wendouree',
    start,
    14,
    async () => {
      breaths++;
      return true;
    }
  );
  assert.deepEqual(
    gently,
    worksAhead(gtfs, 'Southern Cross', 'Wendouree', start, 14)
  );
  assert.equal(gently?.length, 5);
  assert.equal(breaths, 14);
});

test('stops when the trip changes part way', async () => {
  let breaths = 0;
  const gently = await worksAheadGently(
    gtfs,
    'Southern Cross',
    'Wendouree',
    start,
    14,
    async () => ++breaths < 3
  );
  assert.equal(gently, null);
  assert.equal(breaths, 3);
});
