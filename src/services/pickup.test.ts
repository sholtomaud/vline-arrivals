import { test } from 'node:test';
import assert from 'node:assert/strict';
import { textMessage } from './text-message.ts';
import type { Estimate } from './eta-service.ts';

const est: Estimate = {
  journey: {
    dep: 1058,
    arr: 1143,
    mode: 'TRAIN',
    note: null,
    source: 'x',
    temporary: false,
  },
  delay: 19,
  eta: 1162,
  boardedAt: 1077,
};

test('the pick-up message names the station and the time', () => {
  assert.equal(
    textMessage('Wendouree', est, false, 'pickup'),
    'Pick me up at Wendouree station at 19:22 🚆'
  );
});

test('the ETA message is unchanged', () => {
  assert.equal(
    textMessage('Wendouree', est, false, 'eta'),
    'Leaving now 🚆 ETA Wendouree 19:22'
  );
  assert.equal(
    textMessage('Wendouree', est, true),
    'On the 17:38 🚆 ETA Wendouree 19:22'
  );
});
