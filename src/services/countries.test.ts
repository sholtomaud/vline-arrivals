import { test } from 'node:test';
import assert from 'node:assert/strict';
import { REGIONS, byCountry, regionLabel } from './regions.ts';

test('every region says which country it is in', () => {
  for (const r of REGIONS) {
    assert.match(r.country, /^[A-Z]{2}$/, r.id);
    assert.ok(r.countryName, r.id);
    assert.ok(r.abbr, r.id);
  }
});

test('the header label: the short name and the country code', () => {
  assert.deepEqual(REGIONS.map(regionLabel), [
    'Vic, AU',
    'SE Qld, AU',
    'Perth, AU',
    'Auckland, NZ',
  ]);
});

test('lists are grouped by country, in the order they first appear', () => {
  const groups = byCountry([
    ...REGIONS,
    {
      ...REGIONS[0],
      id: 'wlg',
      country: 'NZ',
      countryName: 'New Zealand',
    },
    { ...REGIONS[1], id: 'syd' },
  ]);
  assert.deepEqual(
    groups.map((g) => [g.name, g.regions.map((r) => r.id)]),
    [
      ['Australia', ['vic', 'seq', 'perth', 'syd']],
      ['New Zealand', ['akl', 'wlg']],
    ]
  );
});
