import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  REGIONS,
  addRegionUrl,
  guessRegion,
  regionAt,
  regionFor,
  switchRegion,
} from './regions.ts';
import { formatTime, melbourneClock, setZone } from './eta-service.ts';

test('the bundled regions: Victoria first, then keyless feeds', () => {
  assert.deepEqual(
    REGIONS.map((r) => r.id),
    ['vic', 'seq', 'perth', 'akl']
  );
});

test("first open: the region from the phone's time zone, Victoria otherwise", () => {
  assert.equal(guessRegion(REGIONS, 'Australia/Brisbane').id, 'seq');
  assert.equal(guessRegion(REGIONS, 'Australia/Perth').id, 'perth');
  assert.equal(guessRegion(REGIONS, 'Australia/Melbourne').id, 'vic');
  assert.equal(guessRegion(REGIONS, 'Europe/London').id, 'vic');
});

test('"Use my location": the region whose area you are in', () => {
  assert.equal(regionAt(REGIONS, -27.4698, 153.0251)?.id, 'seq');
  assert.equal(regionAt(REGIONS, -31.9523, 115.8613)?.id, 'perth');
  assert.equal(regionAt(REGIONS, -37.8136, 144.9631)?.id, 'vic');
  assert.equal(regionAt(REGIONS, -33.8688, 151.2093), undefined);
});

test('the chosen region wins; an unknown one falls back to the guess', () => {
  assert.equal(regionFor(REGIONS, 'perth', 'Australia/Brisbane').id, 'perth');
  assert.equal(regionFor(REGIONS, 'mars', 'Australia/Brisbane').id, 'seq');
  assert.equal(regionFor(REGIONS, undefined, 'Australia/Sydney').id, 'vic');
});

test('switching region keeps each region its own trip', () => {
  const vic: { from: string; home: string; region?: string } = {
    from: 'Southern Cross',
    home: 'Wendouree',
  };
  let s = switchRegion(vic, 'vic', 'seq', REGIONS);
  assert.deepEqual([s.region, s.from, s.home], ['seq', '', '']);
  s = switchRegion(
    { ...s, from: 'Ipswich', home: 'Roma Street' },
    'seq',
    'vic',
    REGIONS
  );
  assert.deepEqual(
    [s.region, s.from, s.home],
    ['vic', 'Southern Cross', 'Wendouree']
  );
  s = switchRegion(s, 'vic', 'seq', REGIONS);
  assert.deepEqual([s.from, s.home], ['Ipswich', 'Roma Street']);
});

test('the clock follows the region', () => {
  // 08:00 UTC on 7 Dec 2026: 19:00 in Melbourne (daylight saving), 18:00 in Brisbane, 16:00 in Perth.
  const when = new Date('2026-12-07T08:00:00Z');
  try {
    setZone('Australia/Brisbane');
    assert.equal(formatTime(melbourneClock(when).minutes), '18:00');
    setZone('Australia/Perth');
    assert.equal(formatTime(melbourneClock(when).minutes), '16:00');
  } finally {
    setZone('Australia/Melbourne');
  }
  assert.equal(formatTime(melbourneClock(when).minutes), '19:00');
});

test('asking for a new region opens a pre-filled issue', () => {
  const url = new URL(addRegionUrl());
  assert.equal(
    url.origin + url.pathname,
    'https://github.com/sholtomaud/vline-arrivals/issues/new'
  );
  assert.match(url.searchParams.get('title') ?? '', /^Add a region: /);
  assert.match(url.searchParams.get('body') ?? '', /GTFS/);
});
