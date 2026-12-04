import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanTel, smsHref, textMessage } from './text-message.ts';
import type { Estimate } from './eta-service.ts';

const est: Estimate = {
  journey: {
    dep: 1058,
    arr: 1157,
    mode: 'TRAIN',
    note: null,
    source: 'x',
    temporary: false,
  },
  delay: 19,
  eta: 1176,
  boardedAt: 1077,
};

test('the text is short: leaving now and the ETA', () => {
  assert.equal(
    textMessage('Wendouree', est),
    'Leaving now 🚆 ETA Wendouree 19:36'
  );
});

test('phone numbers keep only what a dialler needs', () => {
  assert.equal(cleanTel(' (04) 1234-5678 '), '0412345678');
  assert.equal(cleanTel('+61 412 345 678'), '+61412345678');
  assert.equal(cleanTel('0412 345 678 ext'), '0412345678');
  assert.equal(cleanTel('12345'), null, 'too short to be a mobile');
  assert.equal(cleanTel(''), null);
  assert.equal(cleanTel('call me'), null);
});

test('the sms link carries the number and the text, for Android and iPhone', () => {
  const href = smsHref('0412 345 678', 'Leaving now 🚆 ETA Wendouree 19:36');
  assert.equal(
    href,
    'sms:0412345678?&body=Leaving%20now%20%F0%9F%9A%86%20ETA%20Wendouree%2019%3A36'
  );
  assert.equal(smsHref('not a number', 'x'), null);
});
