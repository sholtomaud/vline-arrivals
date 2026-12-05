import { test } from 'node:test';
import assert from 'node:assert/strict';
import { plannedMessage } from './text-message.ts';
import type { Journey } from './eta-service.ts';

const j: Journey = {
  dep: 1078,
  arr: 1163,
  mode: 'TRAIN',
  note: null,
  source: 'x',
  temporary: false,
};

test('a service still to come: catching it, and when it gets in', () => {
  assert.equal(
    plannedMessage('Wendouree', j, 1060),
    'Catching the 17:58 🚆 ETA Wendouree 19:23'
  );
});

test('a service that has left: on it', () => {
  assert.equal(
    plannedMessage('Wendouree', j, 1080),
    'On the 17:58 🚆 ETA Wendouree 19:23'
  );
});

test('as a pick-up request', () => {
  assert.equal(
    plannedMessage('Wendouree', j, 1060, 'pickup', 'Mum'),
    'Hi Mum, please pick me up at Wendouree station at 19:23 🚆'
  );
});
