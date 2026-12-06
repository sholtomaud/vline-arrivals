import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { IndexEntry } from './eta-service.ts';
import {
  needs,
  packMode,
  want,
  type PackInfo,
  type PackSettings,
} from './pack-choices.ts';
import { expandList, listsWanted } from './own-list.ts';

const bus: PackInfo = {
  title: 'Buses (Victoria)',
  noun: 'bus',
  plural: 'buses',
  ownList: true,
  default: 'off',
  all: false,
};
const tram: PackInfo = { title: 'Trams', noun: 'tram', plural: 'trams' };
const info = { bus, tram };
const entry = (id: string, stations: string[], pack?: string) =>
  ({ id, title: id, stations, ...(pack ? { pack } : {}) }) as IndexEntry;
const entries = [
  entry('vline', ['Ringwood', 'Southern Cross']),
  entry('901', ['Ringwood', 'Station St/Main Rd, Ringwood'], 'bus'),
];

test("a pack's own default; 'all' only where the region offers it", () => {
  const none: PackSettings = {};
  assert.equal(packMode(none, 'bus', bus), 'off');
  assert.equal(packMode(none, 'tram', tram), 'lines');
  assert.equal(packMode(none, 'tram'), 'lines');
  // Asked for all buses, which the region doesn't offer: the lines trips use.
  assert.equal(packMode({ packModes: { bus: 'all' } }, 'bus', bus), 'lines');
  assert.equal(packMode({ packModes: { bus: 'lines' } }, 'bus', bus), 'lines');
});

test('buses are off until turned on', () => {
  const off = needs({}, entries, ['Station St/Main Rd, Ringwood'], info);
  assert.equal(
    off.note,
    'Station St/Main Rd, Ringwood needs buses, which are turned off in Settings.'
  );
  const on: PackSettings = { packModes: { bus: 'lines' } };
  const r = needs(on, entries, ['Station St/Main Rd, Ringwood'], info);
  assert.equal(r.note, 'Added the bus line for Station St/Main Rd, Ringwood.');
  assert.deepEqual(want(r.settings, entries, info), {
    packs: [],
    lines: ['901'],
  });
  assert.deepEqual(want({ packModes: { bus: 'all' } }, entries, info), {
    packs: [],
    lines: [],
  });
});

test("a pack's own list is fetched only when the pack isn't off", () => {
  const packs = {
    bus: { routes: 1, bytes: 10, catalogue: 'abc', catalogueBytes: 5 },
    tram: { routes: 1, bytes: 10 },
  };
  assert.deepEqual(listsWanted({}, packs, info), []);
  assert.deepEqual(listsWanted({ packModes: { bus: 'lines' } }, packs, info), [
    'bus',
  ]);
});

test('the list expands to index entries with stop names', () => {
  const list = {
    stops: ['Mitcham', 'Ringwood', 'Station St/Main Rd, Ringwood'],
    timetables: [
      { id: '901', title: '901', pack: 'bus', stations: [1, 2] },
      { id: '902', title: '902', pack: 'bus', stations: [1, 0] },
    ],
  };
  assert.deepEqual(
    expandList(list).map((e) => e.stations),
    [
      ['Ringwood', 'Station St/Main Rd, Ringwood'],
      ['Ringwood', 'Mitcham'],
    ]
  );
  assert.equal(expandList(list)[0].pack, 'bus');
});
