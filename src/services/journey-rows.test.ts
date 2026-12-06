import { test } from 'node:test';
import assert from 'node:assert/strict';
import { journeyRows, type LegRow, type StopRow } from './journey-rows.ts';
import type { Journey } from './eta-service.ts';

// 17:40 from Southern Cross (platform 8), into Wendouree at 19:05.
const direct: Journey = {
  dep: 1060,
  arr: 1145,
  mode: 'TRAIN',
  note: null,
  source: 'x',
  temporary: false,
  platform: '8',
  path: [
    { name: 'Southern Cross', t: 1060 },
    { name: 'Footscray', t: 1068 },
    { name: 'Bacchus Marsh', t: 1098 },
    { name: 'Ballarat', t: 1136 },
    { name: 'Wendouree', t: 1145 },
  ],
};

// A train to Roma Street, a 4 minute walk to the busway, then the 08:10 bus.
const change = {
  station: 'Roma Street Busway',
  arr: 482,
  dep: 490,
  mode: 'BUS',
  walkFrom: 'Roma Street',
  walk: 4,
};
const walking: Journey = {
  dep: 465,
  arr: 502,
  mode: 'TRAIN',
  note: null,
  source: 'x',
  temporary: false,
  change,
  changes: [change],
  path: [
    { name: 'Central', t: 465 },
    { name: 'Roma Street', t: 478 },
    { name: 'Roma Street Busway', t: 482 },
    { name: 'Kelvin Grove', t: 502 },
  ],
};

const kinds = (rows: (StopRow | LegRow)[]) =>
  rows.map((r) => (r.type === 'leg' ? `${r.mode}` : `${r.kind} ${r.name}`));

test('a direct trip: where you get on, the ride with its stops folded, where you get off', () => {
  const { rows } = journeyRows(direct)!;
  assert.deepEqual(kinds(rows), [
    'end Southern Cross',
    'TRAIN',
    'end Wendouree',
  ]);
  const [start, leg, end] = rows as [StopRow, LegRow, StopRow];
  assert.equal(start.time, '17:40');
  assert.equal(start.note, 'Platform 8');
  assert.equal(leg.label, 'Train, 3 stops');
  assert.deepEqual(
    leg.stops.map((s) => [s.name, s.time]),
    [
      ['Footscray', '17:48'],
      ['Bacchus Marsh', '18:18'],
      ['Ballarat', '18:56'],
    ]
  );
  assert.equal(end.time, '19:05');
});

test('a walk between stops is its own leg, and the change says it in full', () => {
  const { rows } = journeyRows(walking)!;
  assert.deepEqual(kinds(rows), [
    'end Central',
    'TRAIN',
    'change Roma Street',
    'WALK',
    'change Roma Street Busway',
    'BUS',
    'end Kelvin Grove',
  ]);
  const off = rows[2] as StopRow;
  const walk = rows[3] as LegRow;
  const on = rows[4] as StopRow;
  assert.equal(off.note, 'Get off and walk');
  assert.equal(walk.label, 'Walk 4 min');
  assert.equal(on.note, 'Board the 08:10 bus');
  assert.equal(
    on.spoken,
    'walk 4 min from Roma Street to Roma Street Busway for the 08:10 bus'
  );
  assert.equal((rows[1] as LegRow).label, 'Train, no stops');
});

test('a change on the spot: the next service and when it leaves', () => {
  const c = { station: 'Ballarat', arr: 1136, dep: 1140, mode: 'COACH' };
  const j: Journey = { ...direct, change: c, changes: [c] };
  const { rows } = journeyRows(j)!;
  const at = rows.find(
    (r) => r.type === 'stop' && r.name === 'Ballarat'
  ) as StopRow;
  assert.equal(at.kind, 'change');
  assert.equal(at.time, '18:56');
  assert.equal(at.note, 'Change to the 19:00 coach');
  assert.equal(at.spoken, 'change at Ballarat for the 19:00 coach');
  assert.deepEqual(
    rows.filter((r) => r.type === 'leg').map((r) => (r as LegRow).mode),
    ['TRAIN', 'COACH']
  );
});

test('on board: the vehicle is on its leg, part way; stops behind are passed', () => {
  // 18:00, between Footscray (17:48) and Bacchus Marsh (18:18), on time.
  const { rows, vehicle } = journeyRows(direct, 1080, 0)!;
  assert.deepEqual(vehicle, { leg: 1, mode: 'TRAIN', part: 0.35 });
  const leg = rows[1] as LegRow;
  assert.deepEqual(
    leg.stops.map((s) => s.passed),
    [true, false, false]
  );
  assert.equal((rows[0] as StopRow).passed, true);
});

test('without a path there are no rows', () => {
  assert.equal(journeyRows({ ...direct, path: undefined }), null);
});

test('a Metro train is drawn as Metro, though it is a train in words', () => {
  const c = {
    station: 'Footscray',
    arr: 1039,
    dep: 1048,
    mode: 'TRAIN',
  };
  const metro: Journey = {
    ...direct,
    pack: 'metro',
    change: c,
    changes: [c],
    path: [
      { name: 'Werribee', t: 1022 },
      { name: 'Footscray', t: 1039 },
      { name: 'Ballarat', t: 1116 },
      { name: 'Wendouree', t: 1125 },
    ],
  };
  const legs = journeyRows(metro)!.rows.filter(
    (r) => r.type === 'leg'
  ) as LegRow[];
  assert.deepEqual(
    legs.map((l) => [l.mode, l.look, l.label]),
    [
      ['TRAIN', 'METRO', 'Metro, no stops'],
      ['TRAIN', 'TRAIN', 'Train, 1 stop'],
    ]
  );
});
