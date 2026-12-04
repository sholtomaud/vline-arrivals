import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  readTrip,
  shareText,
  toShared,
  tripUrl,
  type SharedTrip,
} from './share-service.ts';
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
const trip = toShared(
  {
    from: 'Southern Cross',
    home: 'Wendouree',
    date: '2026-12-04',
    boardedAt: 1077,
  },
  est,
  'Sam'
);

test('a trip survives the round trip through a link', () => {
  const url = tripUrl(
    'https://sholtomaud.github.io/vline-arrivals/?old=1#x',
    trip
  );
  assert.ok(
    url.startsWith('https://sholtomaud.github.io/vline-arrivals/?trip=1&')
  );
  assert.ok(!url.includes('old=1') && !url.includes('#x'));
  const query = Object.fromEntries(new URL(url).searchParams);
  assert.deepEqual(readTrip(query), trip);
});

test('malformed or partial links are ignored', () => {
  const good = Object.fromEntries(
    new URL(tripUrl('https://x.test/', trip)).searchParams
  );
  assert.equal(readTrip({}), null);
  assert.equal(readTrip({ ...good, trip: '0' }), null);
  assert.equal(readTrip({ ...good, d: 'yesterday' }), null);
  assert.equal(readTrip({ ...good, b: '17:57' }), null);
  const { from: _from, ...noFrom } = good;
  assert.equal(readTrip(noFrom), null);
});

test('long or odd text is trimmed', () => {
  const t: SharedTrip = {
    ...trip,
    name: 'x'.repeat(100),
    from: 'y'.repeat(100),
  };
  const back = readTrip(
    Object.fromEntries(new URL(tripUrl('https://x.test/', t)).searchParams)
  )!;
  assert.equal(back.name!.length, 30);
  assert.equal(back.from.length, 60);
});

test('the message says the assumption and the ETA', () => {
  assert.equal(
    shareText('Southern Cross', 'Wendouree', est),
    "🚆 I'm on the 17:38 from Southern Cross, running about 19 min late. ETA Wendouree 19:22, all things being equal."
  );
  const withChange: Estimate = {
    ...est,
    eta: 1176,
    journey: {
      ...est.journey,
      arr: 1157,
      change: { station: 'Ballarat', arr: 1134, dep: 1144, mode: 'COACH' },
    },
  };
  assert.match(
    shareText('Southern Cross', 'Wendouree', withChange, 'Sam'),
    /^🚆 Sam is on the 17:38/
  );
  assert.match(
    shareText('Southern Cross', 'Wendouree', withChange),
    /changing at Ballarat to the coach/
  );
  assert.match(
    shareText('Southern Cross', 'Wendouree', { ...est, delay: 0, eta: 1143 }),
    /, on time\. ETA Wendouree 19:03/
  );
});
