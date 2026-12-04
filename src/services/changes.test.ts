import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  changesInBrief,
  changesOf,
  type Estimate,
  type Journey,
} from './eta-service.ts';
import { shareText } from './share-service.ts';

const direct: Journey = {
  dep: 1058,
  arr: 1143,
  mode: 'TRAIN',
  note: null,
  source: 'x',
  temporary: false,
};
const melton = { station: 'Melton', arr: 1095, dep: 1105, mode: 'COACH' };
const ballarat = { station: 'Ballarat', arr: 1160, dep: 1170, mode: 'COACH' };

test('changes in brief', () => {
  assert.equal(changesInBrief(direct), '');
  assert.equal(
    changesInBrief({ ...direct, change: ballarat }),
    'changing at Ballarat to the coach'
  );
  assert.equal(
    changesInBrief({ ...direct, change: melton, changes: [melton, ballarat] }),
    'changing at Melton and Ballarat'
  );
  assert.deepEqual(changesOf({ ...direct, change: ballarat }), [ballarat]);
});

test('two changes are named in the shared message', () => {
  const est: Estimate = {
    journey: { ...direct, change: melton, changes: [melton, ballarat] },
    delay: 19,
    eta: 1201,
    boardedAt: 1077,
  };
  assert.match(
    shareText('Southern Cross', 'Wendouree', est),
    /\(changing at Melton and Ballarat\)/
  );
});
