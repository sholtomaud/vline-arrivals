import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  allStations,
  departingNow,
  formatTime,
  journeysAround,
  journeysOn,
  melbourneClock,
  upcoming,
  type Clock,
  type Timetable,
} from './eta-service.ts';

// Parsed by scraper/parse_pdf.py from a PDF laid out like the Ballarat Line
// timetable (Melbourne to Wendouree, Monday to Friday, from 17:18).
const fixture = JSON.parse(
  readFileSync(
    new URL('./fixtures/ballarat-fixture.json', import.meta.url),
    'utf8'
  )
);
const entry = {
  id: 'fixture',
  title: fixture.title,
  url: '',
  temporary: false,
  validFrom: '2026-08-23',
  validTo: null,
  sha256: 'x',
  stations: [
    ...new Set<string>(
      fixture.tables.flatMap((t: { stations: string[] }) => t.stations)
    ),
  ],
};
const timetables: Timetable[] = [{ entry, tables: fixture.tables }];
const friday = (minutes: number): Clock => ({
  date: '2026-12-04',
  weekday: 4,
  minutes,
});
const at = (hhmm: string) =>
  Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));

test('lists only services that reach the destination', () => {
  const list = journeysOn(timetables, 'Southern Cross', 'Wendouree', friday(0));
  assert.deepEqual(
    list.map((j) => formatTime(j.dep)),
    ['17:18', '17:38', '17:58', '18:18', '18:48', '19:28', '20:08', '20:48']
  );
  assert.equal(formatTime(list[1].arr), '19:03');
});

test('departing now at 17:57 assumes the 17:38 is 19 min late', () => {
  const list = journeysOn(timetables, 'Southern Cross', 'Wendouree', friday(0));
  const est = departingNow(list, at('17:57'))!;
  assert.equal(formatTime(est.journey.dep), '17:38');
  assert.equal(est.delay, 19);
  assert.equal(formatTime(est.eta), '19:22');
});

test('departing exactly on a scheduled time means on time', () => {
  const list = journeysOn(timetables, 'Southern Cross', 'Wendouree', friday(0));
  const est = departingNow(list, at('17:58'))!;
  assert.equal(est.delay, 0);
  assert.equal(formatTime(est.eta), '19:27');
});

test('before the first service, takes the next one as on time', () => {
  const list = journeysOn(timetables, 'Southern Cross', 'Wendouree', friday(0));
  const est = departingNow(list, at('12:00'))!;
  assert.equal(formatTime(est.journey.dep), '17:18');
  assert.equal(est.delay, 0);
});

test('intermediate stations and station-name spelling', () => {
  const list = journeysOn(
    timetables,
    'melton station',
    'BACCHUS MARSH',
    friday(0)
  );
  assert.ok(list.length >= 5);
  assert.equal(
    journeysOn(timetables, 'Wendouree', 'Ballan', friday(0)).length,
    0,
    'wrong direction on a weekday'
  );
});

test('set-down-only stops are not offered for boarding', () => {
  const sat: Clock = { date: '2026-12-05', weekday: 5, minutes: 0 };
  assert.equal(
    journeysOn(timetables, 'Sunshine', 'Southern Cross', sat).length,
    0
  );
  assert.equal(journeysOn(timetables, 'Ballarat', 'Footscray', sat).length, 3);
});

test('runs past midnight from the previous service day', () => {
  const sunEarly: Clock = { date: '2026-12-06', weekday: 6, minutes: 20 };
  const list = journeysAround(
    timetables,
    'Wendouree',
    'Southern Cross',
    sunEarly
  );
  const est = departingNow(list, sunEarly.minutes)!;
  assert.equal(formatTime(est.journey.dep), '23:30');
  assert.equal(est.delay, 50);
  assert.equal(formatTime(est.eta), '01:43');
});

test('a temporary timetable in force replaces the regular one', () => {
  const temp: Timetable = {
    entry: {
      ...entry,
      id: 't',
      title: 'Temp',
      temporary: true,
      validFrom: '2026-11-30',
      validTo: '2026-12-06',
    },
    tables: [
      {
        ...fixture.tables[0],
        services: fixture.tables[0].services.slice(0, 1),
      },
    ],
  };
  assert.equal(
    journeysOn([...timetables, temp], 'Southern Cross', 'Wendouree', friday(0))
      .length,
    1
  );
  const later: Clock = { date: '2026-12-11', weekday: 4, minutes: 0 };
  assert.equal(
    journeysOn([...timetables, temp], 'Southern Cross', 'Wendouree', later)
      .length,
    8
  );
});

test('upcoming and helpers', () => {
  const list = journeysOn(timetables, 'Southern Cross', 'Wendouree', friday(0));
  assert.deepEqual(
    upcoming(list, at('19:00'), 2).map((j) => formatTime(j.dep)),
    ['19:28', '20:08']
  );
  assert.equal(formatTime(1455), '00:15');
  assert.ok(allStations([entry]).includes('Wendouree'));
  const c = melbourneClock(new Date('2026-12-04T06:57:00Z')); // 17:57 AEDT
  assert.deepEqual(c, { date: '2026-12-04', weekday: 4, minutes: at('17:57') });
});

// Shaped like the 30 Nov - 6 Dec 2026 Ballarat temporary timetable: trains
// terminate at Ballarat and coaches run on to Wendouree.
const tempFixture = JSON.parse(
  readFileSync(
    new URL('./fixtures/ballarat-temporary-fixture.json', import.meta.url),
    'utf8'
  )
);
const tempTimetable: Timetable = {
  entry: {
    ...entry,
    id: 'temp',
    title: tempFixture.title,
    temporary: true,
    validFrom: '2026-11-30',
    validTo: '2026-12-06',
  },
  tables: tempFixture.tables,
};

test('a temporary timetable covering the trip wins, with a change to the coach', () => {
  const list = journeysOn(
    [...timetables, tempTimetable],
    'Southern Cross',
    'Wendouree',
    friday(0)
  );
  assert.ok(list.every((j) => j.temporary));
  assert.deepEqual(
    list.map(
      (j) =>
        `${formatTime(j.dep)}-${formatTime(j.arr)} via ${j.change?.station} ${j.change?.mode}`
    ),
    ['17:38-19:12 via Ballarat COACH', '17:58-19:37 via Ballarat COACH']
  );
  const est = departingNow(list, at('17:57'))!;
  assert.equal(formatTime(est.journey.dep), '17:38');
  assert.equal(est.delay, 19);
  assert.equal(formatTime(est.eta), '19:31');
});

test('the temporary timetable stops applying after its dates', () => {
  const nextFriday: Clock = { date: '2026-12-11', weekday: 4, minutes: 0 };
  const list = journeysOn(
    [...timetables, tempTimetable],
    'Southern Cross',
    'Wendouree',
    nextFriday
  );
  assert.equal(list.length, 8);
  assert.ok(list.every((j) => !j.temporary && !j.change));
});

test('a trip with a change is dropped when a direct service is no slower', () => {
  // Both stations are on the direct train, so the regular timetable has no changes.
  const list = journeysOn(timetables, 'Southern Cross', 'Wendouree', friday(0));
  assert.ok(list.every((j) => !j.change));
});

test('services keep their own days when day blocks sit side by side', () => {
  const thursday: Clock = { date: '2026-12-03', weekday: 3, minutes: 0 };
  const saturday: Clock = { date: '2026-12-05', weekday: 5, minutes: 0 };
  const late = (c: Clock) =>
    journeysOn(timetables, 'Southern Cross', 'Ballarat', c)
      .filter((j) => j.dep >= at('21:00') || j.dep < at('11:00'))
      .map((j) => formatTime(j.dep));
  assert.deepEqual(late(thursday), ['21:28', '22:28']);
  assert.deepEqual(late(friday(0)), ['21:28', '22:28', '23:28']);
  assert.deepEqual(late(saturday), ['08:05', '09:05', '10:05']);
});
