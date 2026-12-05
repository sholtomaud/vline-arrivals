import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  formatTime,
  journeysOn,
  type Clock,
  type Timetable,
} from './eta-service.ts';
import { distanceKm, follow, nearestStation } from './tracker.ts';

// A Ballarat line with approximate real coordinates (scraper/tests/make_gtfs_onboard.py):
// the 17:38 and 17:58 Southern Cross - Wendouree, and a Ballarat - Daylesford coach that must be booked.
const routes = JSON.parse(
  readFileSync(
    new URL('./fixtures/gtfs-onboard-fixture.json', import.meta.url),
    'utf8'
  )
).routes as {
  id: string;
  title: string;
  stations: string[];
  tables: Timetable['tables'];
}[];
const timetables: Timetable[] = routes.map((r) => ({
  entry: {
    id: r.id,
    title: r.title,
    url: '',
    temporary: false,
    validFrom: '2026-11-29',
    validTo: '2027-01-30',
    sha256: r.id,
    stations: r.stations,
    source: 'gtfs',
  },
  tables: r.tables,
}));
const friday: Clock = { date: '2026-12-04', weekday: 4, minutes: 0 };
const at = (hhmm: string) =>
  Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));
const list = journeysOn(timetables, 'Southern Cross', 'Wendouree', friday);
const t1738 = list.find((j) => formatTime(j.dep) === '17:38')!;

// Points along the line.
const BACCHUS_MARSH = { lat: -37.6875, lon: 144.4385 };
const HALFWAY_BM_BALLAN = { lat: -37.64375, lon: 144.33255 };
const WENDOUREE = { lat: -37.5378, lon: 143.8236 };
const FAR_AWAY = { lat: -38.15, lon: 144.36 }; // Geelong

test('journeys carry platform, path and booking', () => {
  assert.equal(t1738.platform, '8');
  assert.equal(t1738.path!.length, 8);
  assert.deepEqual(t1738.path![0], {
    name: 'Southern Cross',
    t: at('17:38'),
    lat: -37.8184,
    lon: 144.9525,
  });
  const coach = journeysOn(timetables, 'Ballarat', 'Daylesford', friday)[0];
  assert.equal(coach.booking, true);
  assert.equal(t1738.booking ?? false, false);
});

test('distances', () => {
  assert.ok(Math.abs(distanceKm(BACCHUS_MARSH, WENDOUREE) - 56) < 3);
});

test('on time at Bacchus Marsh', () => {
  const live = follow(t1738, BACCHUS_MARSH, at('18:16'))!;
  assert.equal(live.delay, 0);
  assert.equal(live.near, 'Bacchus Marsh');
});

test('late between stations: the delay from where the train actually is', () => {
  // Timetabled halfway between Bacchus Marsh (18:16) and Ballan (18:34) at 18:25; there at 18:37.
  const live = follow(t1738, HALFWAY_BM_BALLAN, at('18:37'))!;
  assert.equal(live.delay, 12);
  assert.equal(formatTime(live.eta), '19:15');
  assert.ok(live.minutesLeft > 35 && live.minutesLeft < 40);
});

test('off the route gives nothing', () => {
  assert.equal(follow(t1738, FAR_AWAY, at('18:37')), null);
});

test('never earlier than the timetable', () => {
  const live = follow(t1738, HALFWAY_BM_BALLAN, at('18:20'))!;
  assert.equal(live.delay, 0);
});

test('the nearest station', () => {
  assert.equal(nearestStation(t1738, WENDOUREE)!.name, 'Wendouree');
  assert.ok(nearestStation(t1738, WENDOUREE)!.km < 0.1);
});

test('well ahead of the timetable means an earlier service', () => {
  const t1758 = list.find((j) => formatTime(j.dep) === '17:58')!;
  // The 17:58 is timetabled halfway to Ballan at 18:45; being there at 18:37 is 8 min early.
  const live = follow(t1758, HALFWAY_BM_BALLAN, at('18:37'))!;
  assert.equal(live.delay, 0);
  assert.equal(live.early, 8);
  assert.equal(follow(t1738, HALFWAY_BM_BALLAN, at('18:37'))!.early, 0);
});
