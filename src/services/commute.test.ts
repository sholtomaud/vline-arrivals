import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { formatTime, type Clock, type Timetable } from './eta-service.ts';
import {
  groupWarnings,
  remember,
  usualDirection,
  usualService,
  worksAhead,
  type TripRecord,
} from './commute.ts';

const rec = (
  date: string,
  weekday: number,
  hhmm: string,
  from: string,
  to: string,
  dep?: string
): TripRecord => ({
  date,
  weekday,
  minutes: Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3)),
  from,
  to,
  ...(dep ? { dep: Number(dep.slice(0, 2)) * 60 + Number(dep.slice(3)) } : {}),
});
const clock = (date: string, weekday: number, hhmm: string): Clock => ({
  date,
  weekday,
  minutes: Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3)),
});

const week: TripRecord[] = [
  rec('2026-11-30', 0, '07:05', 'Wendouree', 'Southern Cross', '07:02'),
  rec('2026-11-30', 0, '17:40', 'Southern Cross', 'Wendouree', '17:38'),
  rec('2026-12-01', 1, '07:04', 'Wendouree', 'Southern Cross', '07:02'),
  rec('2026-12-01', 1, '17:39', 'Southern Cross', 'Wendouree', '17:38'),
  rec('2026-12-02', 2, '07:06', 'Wendouree', 'Southern Cross', '07:02'),
  rec('2026-12-02', 2, '18:20', 'Southern Cross', 'Wendouree', '18:18'),
  rec('2026-12-03', 3, '17:41', 'Southern Cross', 'Wendouree', '17:38'),
];

test('the usual direction by time of day', () => {
  assert.deepEqual(usualDirection(week, clock('2026-12-04', 4, '06:50')), {
    from: 'Wendouree',
    to: 'Southern Cross',
  });
  assert.deepEqual(usualDirection(week, clock('2026-12-04', 4, '16:30')), {
    from: 'Southern Cross',
    to: 'Wendouree',
  });
  assert.equal(
    usualDirection(week.slice(0, 1), clock('2026-12-04', 4, '06:50')),
    null,
    'one trip is not a habit'
  );
  assert.equal(usualDirection([], clock('2026-12-04', 4, '06:50')), null);
});

test('the usual service on a weekday', () => {
  assert.equal(
    formatTime(
      usualService(
        week,
        'Southern Cross',
        'Wendouree',
        clock('2026-12-04', 4, '17:00')
      )!
    ),
    '17:38'
  );
  assert.equal(
    usualService(
      week,
      'Southern Cross',
      'Wendouree',
      clock('2026-12-05', 5, '17:00')
    ),
    null,
    'not on a Saturday'
  );
  assert.equal(
    usualService(
      week,
      'Ballarat',
      'Wendouree',
      clock('2026-12-04', 4, '17:00')
    ),
    null
  );
});

test('history is kept short, newest last', () => {
  let h: TripRecord[] = [];
  for (let i = 0; i < 250; i++)
    h = remember(h, rec('2026-12-01', 1, '07:00', 'A', 'B'));
  assert.equal(h.length, 200);
});

// GTFS fixture (scraper/tests/make_gtfs.py): the weekday 17:38 Southern Cross - Wendouree
// train, replaced on 30 Nov - 4 Dec 2026 by a train to Ballarat and a replacement coach.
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

test('works ahead: replacement coaches, and how much longer', () => {
  const warnings = worksAhead(
    gtfs,
    'Southern Cross',
    'Wendouree',
    clock('2026-11-29', 6, '09:00'),
    14
  );
  assert.deepEqual(
    warnings.map((w) => w.date),
    ['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04']
  );
  const w = warnings[0];
  assert.equal(w.kind, 'coach');
  assert.equal(w.label, 'Mon 30 Nov');
  assert.equal(w.extra, 14);
  assert.equal(w.text, 'Mon 30 Nov: coach from Ballarat, about 14 min longer');
});

test('works ahead: nothing to say on normal days', () => {
  assert.deepEqual(
    worksAhead(
      gtfs,
      'Southern Cross',
      'Wendouree',
      clock('2026-12-07', 0, '09:00'),
      14
    ),
    []
  );
});

test('works ahead: days in a row with the same change read as one', () => {
  const warnings = worksAhead(
    gtfs,
    'Southern Cross',
    'Wendouree',
    clock('2026-11-29', 6, '09:00'),
    14
  );
  assert.deepEqual(
    groupWarnings(warnings).map((w) => w.text),
    ['Mon 30 Nov to Fri 4 Dec: coach from Ballarat, about 14 min longer']
  );
  const gap = [warnings[0], warnings[2]];
  assert.equal(groupWarnings(gap).length, 2, 'not next to each other');
});
