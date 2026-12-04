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
