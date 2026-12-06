import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  REGIONS,
  byCountry,
  guessRegion,
  regionAt,
  regionLabel,
} from './regions.ts';
import { formatTime, melbourneClock, setZone } from './eta-service.ts';

// The first region outside Australia: Auckland's trains (Auckland Transport's
// open GTFS feed, CC BY 4.0).
const akl = REGIONS.find((r) => r.id === 'akl')!;

test('Auckland is a keyless region in New Zealand, credited', () => {
  assert.ok(akl);
  assert.equal(akl.timezone, 'Pacific/Auckland');
  assert.equal(akl.gtfs, 'https://gtfs.at.govt.nz/gtfs.zip');
  assert.deepEqual(akl.routeTypes, [2]);
  assert.match(akl.credit, /Auckland Transport/);
  assert.match(akl.credit, /CC BY 4\.0/);
  assert.equal(regionLabel(akl), 'Auckland, NZ');
});

test('a phone in New Zealand is offered Auckland on first open', () => {
  assert.equal(guessRegion(REGIONS, 'Pacific/Auckland').id, 'akl');
});

test('"Use my location" in Auckland, not elsewhere in New Zealand', () => {
  assert.equal(regionAt(REGIONS, -36.8443, 174.7676)?.id, 'akl'); // Britomart
  assert.equal(regionAt(REGIONS, -37.0647, 174.9461)?.id, 'akl'); // Papakura
  assert.equal(regionAt(REGIONS, -41.2787, 174.7801), undefined); // Wellington
});

test('it is listed under New Zealand, after Australia', () => {
  const groups = byCountry(REGIONS);
  assert.deepEqual(
    groups.map((g) => g.name),
    ['Australia', 'New Zealand']
  );
  assert.deepEqual(
    groups[1].regions.map((r) => r.id),
    ['akl']
  );
});

test("Auckland's clock, with New Zealand's own daylight saving dates", () => {
  try {
    setZone('Pacific/Auckland');
    // 08:00 UTC on 7 Dec 2026: 21:00 in Auckland (NZDT, +13).
    assert.equal(
      formatTime(melbourneClock(new Date('2026-12-07T08:00:00Z')).minutes),
      '21:00'
    );
    // 28 Sep 2026: New Zealand has begun daylight saving (27 Sep), Victoria
    // hasn't (4 Oct): 21:00 in Auckland while it is 18:00 in Melbourne.
    const gap = new Date('2026-09-28T08:00:00Z');
    assert.equal(formatTime(melbourneClock(gap).minutes), '21:00');
    setZone('Australia/Melbourne');
    assert.equal(formatTime(melbourneClock(gap).minutes), '18:00');
    // 7 Jul 2026, winter in both: 20:00 in Auckland (NZST, +12).
    setZone('Pacific/Auckland');
    const winter = melbourneClock(new Date('2026-07-07T08:00:00Z'));
    assert.equal(formatTime(winter.minutes), '20:00');
    assert.equal(winter.date, '2026-07-07');
  } finally {
    setZone('Australia/Melbourne');
  }
});

test("the day turns over at Auckland's midnight", () => {
  try {
    setZone('Pacific/Auckland');
    // 11:30 UTC on 6 Dec is 00:30 on 7 Dec in Auckland (a Monday).
    const c = melbourneClock(new Date('2026-12-06T11:30:00Z'));
    assert.deepEqual(
      [c.date, c.weekday, formatTime(c.minutes)],
      ['2026-12-07', 0, '00:30']
    );
  } finally {
    setZone('Australia/Melbourne');
  }
});
