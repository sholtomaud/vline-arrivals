import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  journeysOn,
  stationGroups,
  type IndexEntry,
  type Table,
  type Timetable,
} from './eta-service.ts';
import { packLinesFor, packsFor, wantedEntries } from './packs.ts';

const entry = (
  id: string,
  sections: string[],
  stations: string[],
  extra: Partial<IndexEntry> = {}
): IndexEntry => ({
  id,
  title: id,
  url: '',
  temporary: false,
  validFrom: null,
  validTo: null,
  sha256: id,
  source: 'gtfs',
  sections,
  stations,
  ...extra,
});

const vline = entry(
  'v',
  ['Train'],
  ['Southern Cross', 'Footscray', 'Ballarat', 'Wendouree']
);
const metro = entry(
  'm',
  ['Metro'],
  ['Werribee', 'Footscray', 'Southern Cross', 'Flinders Street'],
  { pack: 'metro' }
);
const coach = entry('c', ['Coach'], ['Ballarat', 'Apollo Bay']);
const oldPdf = entry('p', [], ['Wendouree'], { source: 'pdf', fallback: true });
const all = [vline, metro, coach, oldPdf];

test('Metro-only stations get their own group, after V/Line trains', () => {
  assert.deepEqual(
    stationGroups(all).map((o) => `${o.group}: ${o.name}`),
    [
      'V/Line train stations: Ballarat',
      'V/Line train stations: Footscray',
      'V/Line train stations: Southern Cross',
      'V/Line train stations: Wendouree',
      'Metro train stations: Flinders Street',
      'Metro train stations: Werribee',
      'V/Line coach stops: Apollo Bay',
    ]
  );
});

test('a trip needs the Metro pack only for a Metro-only station', () => {
  assert.deepEqual(packsFor(all, ['Werribee', 'Wendouree']), ['metro']);
  assert.deepEqual(packsFor(all, ['wendouree', 'FLINDERS STREET']), ['metro']);
  assert.deepEqual(packsFor(all, ['Southern Cross', 'Wendouree']), []);
  assert.deepEqual(packsFor(all, ['Footscray', '']), []);
});

const metro2 = entry(
  'm2',
  ['Metro'],
  ['Frankston', 'Flinders Street', 'Southern Cross'],
  { pack: 'metro' }
);

test('only the Metro lines a trip uses', () => {
  const lines = [...all, metro2];
  assert.deepEqual(packLinesFor(lines, ['Werribee', 'Wendouree']), ['m']);
  assert.deepEqual(packLinesFor(lines, ['Frankston', 'Werribee']), ['m', 'm2']);
  // Stations V/Line already serves need no Metro line.
  assert.deepEqual(packLinesFor(lines, ['Southern Cross', 'Footscray']), []);
  assert.deepEqual(
    wantedEntries(lines, [], ['m2']).map((e) => e.id),
    ['v', 'c', 'm2']
  );
});

test('what to download: no packs unless asked for, no PDFs GTFS replaces', () => {
  assert.deepEqual(
    wantedEntries(all, []).map((e) => e.id),
    ['v', 'c']
  );
  assert.deepEqual(
    wantedEntries(all, ['metro']).map((e) => e.id),
    ['v', 'm', 'c']
  );
  // Without any GTFS, the PDFs are all there is.
  assert.deepEqual(
    wantedEntries([oldPdf], []).map((e) => e.id),
    ['p']
  );
});

// Weekdays in December 2026.
const cal = { calendars: { WK: ['2026-12-07'] } };
const table = (
  stations: string[],
  stops: Table['services'][0]['stops'],
  mode = 'TRAIN'
): Table => ({
  direction: null,
  dayLabel: 'GTFS calendar',
  days: { weekdays: [0, 1, 2, 3, 4, 5, 6], publicHolidays: false, dates: [] },
  stations,
  services: [{ mode, note: null, cal: 'WK', stops }],
  ...cal,
});

test('first mile on Metro: Werribee to Wendouree, with one change', () => {
  const timetables: Timetable[] = [
    {
      entry: metro,
      tables: [
        table(
          ['Werribee', 'Footscray', 'Southern Cross', 'Flinders Street'],
          [
            [0, 1025, 1025, ''],
            [1, 1042, 1043, ''],
            [2, 1049, 1050, ''],
            [3, 1053, 1053, ''],
          ]
        ),
      ],
    },
    {
      entry: vline,
      tables: [
        table(
          ['Southern Cross', 'Footscray', 'Ballarat', 'Wendouree'],
          [
            [0, 1058, 1058, 'u'],
            [1, 1066, 1066, 'u'],
            [2, 1134, 1136, ''],
            [3, 1143, 1143, 'd'],
          ]
        ),
      ],
    },
  ];
  const clock = { date: '2026-12-07', weekday: 0, minutes: 1000 };
  const [j] = journeysOn(timetables, 'Werribee', 'Wendouree', clock);
  assert.equal(j.dep, 1025);
  assert.equal(j.arr, 1143);
  // Footscray or Southern Cross both make the 17:38; the shorter wait wins.
  assert.equal(j.change?.station, 'Southern Cross');
  assert.equal(j.change?.dep, 1058);
  assert.equal(j.change?.mode, 'TRAIN');
});

test('no Metro hop just to leave a few minutes later for the same arrival', () => {
  // The direct V/Line train leaves Southern Cross 17:46 and passes Flinders
  // Street 17:52; a Metro train leaves 17:48 and reaches Flinders Street 17:52.
  const timetables: Timetable[] = [
    {
      entry: vline,
      tables: [
        table(
          ['Southern Cross', 'Flinders Street', 'Traralgon'],
          [
            [0, 1066, 1066, ''],
            [1, 1072, 1072, ''],
            [2, 1213, 1213, ''],
          ]
        ),
      ],
    },
    {
      entry: metro,
      tables: [
        table(
          ['Southern Cross', 'Flinders Street'],
          [
            [0, 1068, 1068, ''],
            [1, 1072, 1072, ''],
          ]
        ),
      ],
    },
  ];
  const clock = { date: '2026-12-07', weekday: 0, minutes: 1000 };
  const list = journeysOn(timetables, 'Southern Cross', 'Traralgon', clock);
  assert.deepEqual(
    list.map((j) => [j.dep, j.arr, j.changes?.length ?? 0]),
    [[1066, 1213, 0]]
  );
});
