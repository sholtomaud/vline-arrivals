import { test } from 'node:test';
import assert from 'node:assert/strict';
import { matchStations, stationGroups } from './eta-service.ts';
import type { IndexEntry } from './eta-service.ts';

const e = (
  id: string,
  source: 'gtfs' | 'pdf',
  sections: string[],
  stations: string[]
): IndexEntry => ({
  id,
  title: id,
  url: '',
  temporary: false,
  validFrom: null,
  validTo: null,
  sha256: id,
  source,
  sections,
  stations,
});

test('stations are grouped by network, train stations first', () => {
  const groups = stationGroups([
    e('t', 'gtfs', ['Train'], ['Southern Cross', 'Ballarat', 'Wendouree']),
    e(
      'c',
      'gtfs',
      ['Coach'],
      ['Ballarat', 'Apollo Bay', 'General Store, Nathalia']
    ),
    e('p', 'pdf', [], ['BALLARAT arr 11.50']),
  ]);
  assert.deepEqual(groups, [
    { name: 'Ballarat', group: 'V/Line train stations' },
    { name: 'Southern Cross', group: 'V/Line train stations' },
    { name: 'Wendouree', group: 'V/Line train stations' },
    { name: 'Apollo Bay', group: 'V/Line coach stops' },
    { name: 'General Store, Nathalia', group: 'V/Line coach stops' },
  ]);
});

test('without GTFS data, PDF names are one group', () => {
  assert.deepEqual(
    stationGroups([e('p', 'pdf', [], ['Wendouree', 'Ballarat'])]),
    [
      { name: 'Ballarat', group: 'Stations' },
      { name: 'Wendouree', group: 'Stations' },
    ]
  );
});

test('type-ahead: starts-with first, then word starts, then anywhere', () => {
  const all = [
    'Ballarat',
    'Ballan',
    'North Ballarat',
    'Wendouree',
    'Southern Cross',
    'Lal Lal',
  ].map((name) => ({
    name,
    group: 'g',
  }));
  assert.deepEqual(
    matchStations(all, 'bal').map((s) => s.name),
    ['Ballan', 'Ballarat', 'North Ballarat']
  );
  assert.deepEqual(
    matchStations(all, 'lal').map((s) => s.name),
    ['Lal Lal']
  );
  assert.deepEqual(
    matchStations(all, 'arat').map((s) => s.name),
    ['Ballarat', 'North Ballarat']
  );
  assert.equal(matchStations(all, '').length, 6);
});
