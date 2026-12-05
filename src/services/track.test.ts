import { test } from 'node:test';
import assert from 'node:assert/strict';
import { trackModel } from './track.ts';
import type { Journey } from './eta-service.ts';

// 17:40 from Southern Cross, timetabled into Wendouree at 19:05.
const direct: Journey = {
  dep: 1060,
  arr: 1145,
  mode: 'TRAIN',
  note: null,
  source: 'x',
  temporary: false,
  path: [
    { name: 'Southern Cross', t: 1060 },
    { name: 'Footscray', t: 1068 },
    { name: 'Bacchus Marsh', t: 1098 },
    { name: 'Ballarat', t: 1136 },
    { name: 'Wendouree', t: 1145 },
  ],
};

test('stations are spaced evenly from left to right, ends and stops marked', () => {
  const m = trackModel(direct)!;
  assert.deepEqual(
    m.stops.map((s) => [s.name, s.x, s.kind]),
    [
      ['Southern Cross', 0, 'end'],
      ['Footscray', 0.25, 'stop'],
      ['Bacchus Marsh', 0.5, 'stop'],
      ['Ballarat', 0.75, 'stop'],
      ['Wendouree', 1, 'end'],
    ]
  );
  assert.deepEqual(m.segments, [{ x0: 0, x1: 1, mode: 'TRAIN' }]);
  assert.equal(m.at, undefined, 'no train drawn unless you are on it');
  assert.equal(m.summary, 'Direct, 3 stops on the way');
});

test('on the train: where it is, from the time and the delay', () => {
  // 18:00, running 4 min late: it is where the timetable has it at 17:56.
  const m = trackModel(direct, 1080, 4)!;
  // 17:56 is 8 of the 30 minutes from Footscray (17:48) to Bacchus Marsh (18:18).
  assert.ok(Math.abs(m.at! - (0.25 + 0.25 * (8 / 30))) < 1e-9);
  assert.deepEqual(
    m.stops.map((s) => s.passed),
    [true, true, false, false, false]
  );
  assert.equal(m.next?.name, 'Bacchus Marsh');
  assert.equal(m.summary, 'Next stop Bacchus Marsh, about 18:22');
  assert.equal(
    trackModel(direct, 1140, 0)!.summary,
    'Wendouree is next: your stop'
  );
  assert.equal(trackModel(direct, 1050, 0)!.at, 0);
  assert.equal(
    trackModel(direct, 1050, 0)!.summary,
    'Leaves Southern Cross at 17:40'
  );
  assert.equal(trackModel(direct, 1200, 0)!.at, 1);
  assert.equal(trackModel(direct, 1200, 0)!.summary, 'At Wendouree');
});

test('a change: the coach part is its own segment, and the train waits there', () => {
  const j: Journey = {
    ...direct,
    arr: 1170,
    change: { station: 'Ballarat', arr: 1136, dep: 1150, mode: 'COACH' },
    path: [...direct.path!.slice(0, 4), { name: 'Wendouree', t: 1170 }],
  };
  const m = trackModel(j)!;
  assert.deepEqual(
    m.stops.map((s) => s.kind),
    ['end', 'stop', 'stop', 'change', 'end']
  );
  assert.deepEqual(m.segments, [
    { x0: 0, x1: 0.75, mode: 'TRAIN' },
    { x0: 0.75, x1: 1, mode: 'COACH' },
  ]);
  assert.equal(m.summary, 'Change at Ballarat, 2 stops on the way');
  // 19:05: off the train at Ballarat (18:56), the coach leaves at 19:10.
  const waiting = trackModel(j, 1145, 0)!;
  assert.equal(waiting.at, 0.75);
  assert.equal(waiting.summary, 'Change at Ballarat for the 19:10 coach');
  assert.ok(Math.abs(trackModel(j, 1160, 0)!.at! - (0.75 + 0.25 * 0.5)) < 1e-9);
});

test('without a path there is nothing to draw', () => {
  assert.equal(trackModel({ ...direct, path: undefined }), null);
  assert.equal(trackModel({ ...direct, path: [direct.path![0]] }), null);
  assert.equal(
    trackModel({ ...direct, path: [direct.path![0], direct.path![4]] })!
      .summary,
    'Direct, no stops on the way'
  );
});
