/**
 * Prints what the app would answer for a few common trips, from a data
 * folder: a quick sanity check of freshly scraped timetables.
 *
 *   node scripts/eta-report.ts public/data [YYYY-MM-DD]
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  departingNow,
  formatTime,
  journeysAround,
  melbourneClock,
  type Clock,
  type Timetable,
} from '../src/services/eta-service.ts';

const dir = process.argv[2] ?? 'public/data';
const index = JSON.parse(readFileSync(join(dir, 'index.json'), 'utf8'));
const timetables: Timetable[] = index.timetables.map(
  (entry: Timetable['entry']) => ({
    entry,
    tables: JSON.parse(
      readFileSync(join(dir, 'timetables', `${entry.id}.json`), 'utf8')
    ).tables,
  })
);

const today = melbourneClock(new Date());
const start = process.argv[3] ?? today.date;
const days = [0, 1, 5].map((n) => {
  const d = new Date(`${start}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return {
    date: d.toISOString().slice(0, 10),
    weekday: (d.getUTCDay() + 6) % 7,
  };
});
const trips = [
  ['Southern Cross', 'Wendouree'],
  ['Southern Cross', 'Bendigo'],
  ['Southern Cross', 'Geelong'],
  ['Southern Cross', 'Traralgon'],
  ['Southern Cross', 'Warrnambool'],
  ['Southern Cross', 'Albury'],
];

for (const { date, weekday } of days) {
  console.log(`\n### ${date}, departing now at 17:57`);
  for (const [from, to] of trips) {
    const clock: Clock = { date, weekday, minutes: 17 * 60 + 57 };
    const list = journeysAround(timetables, from, to, clock);
    const est = departingNow(list, clock.minutes);
    if (!est) {
      console.log(`- ${from} → ${to}: no service found`);
      continue;
    }
    const j = est.journey;
    const change = j.change
      ? `, change at ${j.change.station} to the ${formatTime(j.change.dep)} ${j.change.mode.toLowerCase()}`
      : '';
    console.log(
      `- ${from} → ${to}: the ${formatTime(j.dep)} ${j.mode.toLowerCase()}${change}, ` +
        `timetabled ${formatTime(j.arr)}, ${est.delay} min late → ETA ${formatTime(est.eta)} ` +
        `(${list.length} trips that day; ${j.source})`
    );
    const around = list.filter(
      (x) => x.dep >= clock.minutes - 150 && x.dep <= clock.minutes + 90
    );
    console.log(
      `  - departures 15:27–19:27: ${around.map((x) => formatTime(x.dep)).join(' ') || 'none'}`
    );
  }
}
