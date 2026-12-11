import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HERE, journeysFromHere, stopsNear } from './from-here.ts';
import { upcoming, type Timetable } from './eta-service.ts';
import { journeyRows, type LegRow, type StopRow } from './journey-rows.ts';

const every = (first: number, gap: number, n: number) =>
  Array.from({ length: n }, (_, i) => first + gap * i);
const line = (
  id: string,
  stations: string[],
  coords: [number, number][],
  hops: number[],
  starts: number[]
): Timetable => ({
  entry: {
    id,
    title: id,
    url: '',
    source: 'gtfs',
    temporary: false,
    validFrom: null,
    validTo: null,
    sha256: id,
    stations,
  },
  tables: [
    {
      direction: null,
      dayLabel: 'Every day',
      days: {
        weekdays: [0, 1, 2, 3, 4, 5, 6],
        publicHolidays: false,
        dates: [],
      },
      stations,
      coords,
      services: starts.map((s) => ({
        mode: 'TRAIN',
        note: null,
        stops: stations.map((_, k) => [k, s + hops[k], s + hops[k], '']),
      })),
    },
  ],
});

const FOOTSCRAY: [number, number] = [-37.8014, 144.9031];
const WEST: [number, number] = [-37.8014, 144.8955]; // ~700 m west
const BALLARAT: [number, number] = [-37.5587, 143.8597];
// Footscray to Ballarat every 20 min from 07:00 (70 min); "West Footscray"
// to Ballarat every 30 min from 07:05 (60 min).
const timetables = [
  line(
    'slow',
    ['Footscray', 'Ballarat'],
    [FOOTSCRAY, BALLARAT],
    [0, 70],
    every(420, 20, 40)
  ),
  line(
    'fast',
    ['West Footscray', 'Ballarat'],
    [WEST, BALLARAT],
    [0, 60],
    every(425, 30, 30)
  ),
];
// 300 m east of Footscray station.
const nearFootscray = { lat: -37.8014, lon: 144.9065 };
const clock = (minutes: number) => ({
  date: '2026-12-07',
  weekday: 0,
  minutes,
});

test('stops in walking reach, nearest first, with walking time', () => {
  const near = stopsNear(timetables, nearFootscray);
  assert.deepEqual(
    near.stops.map((s) => [s.name, Math.round(s.metres / 10) * 10, s.minutes]),
    [
      ['Footscray', 300, 6],
      ['West Footscray', 970, 15],
    ]
  );
  // Ballarat is 90 km away: not in reach.
  assert.ok(!near.stops.some((s) => s.name === 'Ballarat'));
});

test('nothing in reach: the nearest stop, and how far', () => {
  const near = stopsNear(timetables, { lat: -37.7, lon: 144.7 });
  assert.deepEqual(near.stops, []);
  assert.equal(near.nearest?.name, 'West Footscray');
  assert.ok(near.nearest!.metres > 15_000);
});

test('a journey from here includes the walk, and you must be able to make it', () => {
  // 08:00: the 08:00 from Footscray leaves before you could walk there (6 min).
  const list = journeysFromHere(
    timetables,
    nearFootscray,
    'Ballarat',
    clock(480)
  );
  const fromFootscray = upcoming(list, 480, 10).filter(
    (j) => j.walkStart?.to === 'Footscray'
  );
  assert.equal(fromFootscray[0].walkStart?.minutes, 6);
  assert.equal(fromFootscray[0].dep, 500); // the 08:20, leaving here by 08:14
  assert.equal(fromFootscray[0].arr, 570);
  // Nothing you'd have to have left already for.
  for (const j of upcoming(list, 480, 10))
    assert.ok(j.dep - j.walkStart!.minutes >= 480);
});

test('of the stops in reach, journeys beaten by another are not kept', () => {
  const list = journeysFromHere(
    timetables,
    nearFootscray,
    'Ballarat',
    clock(480)
  );
  // Each kept journey either leaves later or arrives earlier than every other.
  for (const a of list)
    for (const b of list)
      if (a !== b) {
        const leaveA = a.dep - a.walkStart!.minutes;
        const leaveB = b.dep - b.walkStart!.minutes;
        assert.ok(
          !(
            leaveB >= leaveA &&
            b.arr <= a.arr &&
            (leaveB > leaveA || b.arr < a.arr)
          ),
          `${a.walkStart!.to} ${a.dep} is beaten by ${b.walkStart!.to} ${b.dep}`
        );
      }
  // West Footscray's line is kept where nothing beats it.
  assert.ok(list.some((j) => j.walkStart!.to === 'West Footscray'));
});

test('on the journey line: your location, the walk, then the ride', () => {
  const list = journeysFromHere(
    timetables,
    nearFootscray,
    'Ballarat',
    clock(480)
  );
  const j = upcoming(list, 480, 10).find(
    (x) => x.walkStart?.to === 'Footscray'
  )!;
  const { rows } = journeyRows(j)!;
  const [here, walk, board] = rows as [StopRow, LegRow, StopRow];
  assert.deepEqual([here.name, here.kind, here.time], [HERE, 'end', '08:14']);
  assert.deepEqual([walk.mode, walk.label], ['WALK', 'Walk 6 min, 300 m']);
  assert.deepEqual(
    [board.name, board.kind, board.note],
    ['Footscray', 'change', 'Board the 08:20 train']
  );
  assert.equal((rows.at(-1) as StopRow).name, 'Ballarat');
});

test('without a walk, nothing changes', () => {
  const plain = {
    ...upcoming(
      journeysFromHere(timetables, nearFootscray, 'Ballarat', clock(480)),
      480,
      1
    )[0],
  };
  delete plain.walkStart;
  const { rows } = journeyRows(plain)!;
  assert.equal((rows[0] as StopRow).name, 'Footscray');
});
