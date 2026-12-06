import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  changesInBrief,
  journeysOn,
  modeName,
  type IndexEntry,
  type Table,
  type Timetable,
} from './eta-service.ts';
import { trackModel } from './track.ts';

const entry = (id: string, stations: string[]): IndexEntry => ({
  id,
  title: id,
  url: '',
  temporary: false,
  validFrom: null,
  validTo: null,
  sha256: id,
  source: 'gtfs',
  stations,
});
const table = (
  stations: string[],
  coords: [number, number][],
  mode: string,
  runs: number[][]
): Table => ({
  direction: null,
  dayLabel: 'GTFS calendar',
  days: { weekdays: [0, 1, 2, 3, 4, 5, 6], publicHolidays: false, dates: [] },
  stations,
  coords,
  calendars: { D: ['2026-12-07'] },
  services: runs.map((times) => ({
    mode,
    note: null,
    cal: 'D',
    stops: times.map((t, k) => [k, t, t, '']),
  })),
});

// A train into Roma Street (08:00 to 08:05), and buses from the busway stop
// about 130 m away at 08:07 and 08:10, 12 minutes to Kelvin Grove.
const CENTRAL: [number, number] = [-27.466, 153.0257];
const ROMA_STREET: [number, number] = [-27.4655, 153.019];
const BUSWAY: [number, number] = [-27.4648, 153.0201];
const KELVIN_GROVE: [number, number] = [-27.452, 153.012];
const network = (busway = BUSWAY): Timetable[] => [
  {
    entry: entry('train', ['Central', 'Roma Street']),
    tables: [
      table(['Central', 'Roma Street'], [CENTRAL, ROMA_STREET], 'TRAIN', [
        [480, 485],
      ]),
    ],
  },
  {
    entry: entry('bus', ['Roma Street Busway', 'Kelvin Grove']),
    tables: [
      table(
        ['Roma Street Busway', 'Kelvin Grove'],
        [busway, KELVIN_GROVE],
        'BUS',
        [
          [487, 499],
          [490, 502],
        ]
      ),
    ],
  },
];
const clock = { date: '2026-12-07', weekday: 0, minutes: 470 };

test('a change can be a short walk to a stop with another name', () => {
  const [j] = journeysOn(network(), 'Central', 'Kelvin Grove', clock);
  // 130 m: 2 minutes' walk and 2 to find the stop, so the 08:07 is missed.
  assert.deepEqual(
    [j.dep, j.arr, j.change],
    [
      480,
      502,
      {
        station: 'Roma Street Busway',
        walkFrom: 'Roma Street',
        walk: 4,
        arr: 485,
        dep: 490,
        mode: 'BUS',
        source: 'bus',
      },
    ]
  );
  assert.equal(
    changesInBrief(j),
    'walking 4 min from Roma Street to Roma Street Busway for the bus'
  );
});

test('no walking further than 400 m', () => {
  // The stop moved about 650 m away.
  const far: [number, number] = [-27.4605, 153.0225];
  assert.deepEqual(
    journeysOn(network(far), 'Central', 'Kelvin Grove', clock),
    []
  );
});

test('the line shows the walk between the two stops', () => {
  const [j] = journeysOn(network(), 'Central', 'Kelvin Grove', clock);
  const m = trackModel(j)!;
  assert.deepEqual(
    m.stops.map((s) => [s.name, s.kind]),
    [
      ['Central', 'end'],
      ['Roma Street', 'change'],
      ['Roma Street Busway', 'change'],
      ['Kelvin Grove', 'end'],
    ]
  );
  assert.deepEqual(
    m.segments.map((s) => s.mode),
    ['TRAIN', 'WALK', 'BUS']
  );
  // Waiting at the busway stop for the 08:10.
  assert.equal(
    trackModel(j, 489, 0)!.summary,
    'Change at Roma Street Busway for the 08:10 bus'
  );
});

test('every GTFS mode has a name', () => {
  assert.deepEqual(
    [
      'TRAIN',
      'COACH',
      'BUS',
      'TRAM',
      'LIGHT_RAIL',
      'METRO',
      'FERRY',
      'CABLE_CAR',
      'FUNICULAR',
      'MONORAIL',
      'WALK',
      'HOVERCRAFT',
    ].map(modeName),
    [
      'train',
      'coach',
      'bus',
      'tram',
      'light rail',
      'metro',
      'ferry',
      'cable car',
      'funicular',
      'monorail',
      'walk',
      'service',
    ]
  );
});
