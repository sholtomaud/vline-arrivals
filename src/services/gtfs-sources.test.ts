import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  allStations,
  departingNow,
  formatTime,
  journeysOn,
  type Clock,
  type IndexEntry,
  type Timetable,
} from './eta-service.ts';

// Built by scraper/gtfs.py from scraper/tests/make_gtfs.py: a weekday
// 17:38 Southern Cross - Wendouree train, replaced on 30 Nov - 4 Dec 2026 by
// a train to Ballarat and a replacement coach; a Ballarat - Apollo Bay coach.
const read = (name: string) =>
  JSON.parse(
    readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8')
  );
const routes = read('gtfs-fixture.json').routes as {
  id: string;
  title: string;
  stations: string[];
  tables: Timetable['tables'];
}[];
const base = {
  url: '',
  validFrom: '2026-11-29',
  validTo: '2027-01-30',
  sha256: 'x',
  temporary: false,
};
const gtfs: Timetable[] = routes.map((r) => ({
  entry: {
    ...base,
    id: r.id,
    title: r.title,
    stations: r.stations,
    source: 'gtfs',
  },
  tables: r.tables,
}));

const pdf = read('ballarat-fixture.json');
const pdfStations = [
  ...new Set<string>(
    pdf.tables.flatMap((t: { stations: string[] }) => t.stations)
  ),
];
const regularPdf: Timetable = {
  entry: {
    ...base,
    id: 'pdf',
    title: 'Wendouree - Melbourne (PDF)',
    validFrom: '2026-08-23',
    validTo: null,
    source: 'pdf',
    fallback: true,
    stations: [...pdfStations, 'BALLARAT arr 11.50'],
  },
  tables: pdf.tables,
};
const tempPdf = read('ballarat-temporary-fixture.json');
const temporaryPdf = (superseded: boolean): Timetable => ({
  entry: {
    ...base,
    id: 'temp',
    title: 'Ballarat temporary timetable (PDF)',
    temporary: true,
    validFrom: '2026-11-30',
    validTo: '2026-12-06',
    source: 'pdf',
    superseded,
  },
  tables: tempPdf.tables,
});

const day = (date: string, weekday: number): Clock => ({
  date,
  weekday,
  minutes: 0,
});
const at = (hhmm: string) =>
  Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));
const show = (list: ReturnType<typeof journeysOn>) =>
  list.map(
    (j) =>
      `${formatTime(j.dep)}-${formatTime(j.arr)}${j.change ? ` via ${j.change.station} ${j.change.mode}` : ''}`
  );

test('GTFS calendars: the through train on a normal weekday', () => {
  const list = journeysOn(
    gtfs,
    'Southern Cross',
    'Wendouree',
    day('2026-12-07', 0)
  );
  assert.deepEqual(show(list), ['17:38-19:03']);
  assert.equal(
    journeysOn(gtfs, 'Southern Cross', 'Wendouree', day('2026-12-05', 5))
      .length,
    0
  );
});

test('GTFS calendars: works week, train then replacement coach', () => {
  const list = journeysOn(
    gtfs,
    'Southern Cross',
    'Wendouree',
    day('2026-12-02', 2)
  );
  assert.deepEqual(show(list), ['17:38-19:17 via Ballarat COACH']);
  const est = departingNow(list, at('17:57'))!;
  assert.equal(formatTime(est.eta), '19:36');
});

test('with GTFS, regular PDF timetables are ignored', () => {
  const list = journeysOn(
    [...gtfs, regularPdf],
    'Southern Cross',
    'Wendouree',
    day('2026-12-07', 0)
  );
  assert.deepEqual(show(list), ['17:38-19:03']);
  assert.ok(list.every((j) => !j.source.includes('PDF')));
});

test('without GTFS, the PDFs are used as before', () => {
  const list = journeysOn(
    [regularPdf],
    'Southern Cross',
    'Wendouree',
    day('2026-12-07', 0)
  );
  assert.equal(list.length, 8);
});

test('a temporary PDF overrides GTFS only when GTFS lacks its services', () => {
  const kept = journeysOn(
    [...gtfs, temporaryPdf(false)],
    'Southern Cross',
    'Wendouree',
    day('2026-12-02', 2)
  );
  assert.ok(kept.every((j) => j.source.includes('temporary')));
  const superseded = journeysOn(
    [...gtfs, temporaryPdf(true)],
    'Southern Cross',
    'Wendouree',
    day('2026-12-02', 2)
  );
  assert.deepEqual(show(superseded), ['17:38-19:17 via Ballarat COACH']);
  assert.ok(superseded.every((j) => !j.source.includes('PDF')));
});

test('station pickers list official GTFS names only', () => {
  const entries: IndexEntry[] = [...gtfs, regularPdf].map((t) => t.entry);
  const names = allStations(entries);
  assert.ok(names.includes('Apollo Bay') && names.includes('Wendouree'));
  assert.ok(!names.some((n) => /\d|\barr\b/.test(n)), names.join(', '));
  assert.ok(
    allStations([regularPdf.entry]).includes('BALLARAT arr 11.50'),
    'PDF names only without GTFS'
  );
});
