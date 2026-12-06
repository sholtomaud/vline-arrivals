/**
 * Your commute, learned on the phone: which way you usually go at this time
 * of day, which service you usually catch, and what's changed on the days
 * ahead (works, replacement coaches). No DOM here, so it is unit-tested with
 * `node --test`.
 */
import {
  changesOf,
  journeysOn,
  norm,
  type Clock,
  type Journey,
  type Timetable,
} from './eta-service.ts';

/** One trip you started: when, between where, and on which service. */
export interface TripRecord {
  date: string;
  weekday: number;
  /** Minutes after midnight when you started it. */
  minutes: number;
  from: string;
  to: string;
  /** The service's departure, when known. */
  dep?: number;
}

const KEEP = 200;

/** Adds a trip to the history, keeping the newest 200. */
export function remember(
  history: TripRecord[],
  trip: TripRecord
): TripRecord[] {
  return [...history, trip].slice(-KEEP);
}

const half = (minutes: number) => (minutes < 12 * 60 ? 'morning' : 'later');
const dayClass = (weekday: number) => (weekday < 5 ? 'weekday' : 'weekend');

/**
 * The trip you usually make at this time of day (morning, or afternoon and
 * evening), if you've made it at least twice and more than any other.
 */
export function usualDirection(
  history: TripRecord[],
  clock: Clock
): { from: string; to: string } | null {
  const counts = new Map<string, { from: string; to: string; n: number }>();
  for (const r of history) {
    if (half(r.minutes) !== half(clock.minutes)) continue;
    const key = `${norm(r.from)}>${norm(r.to)}`;
    const c = counts.get(key) ?? { from: r.from, to: r.to, n: 0 };
    c.n++;
    counts.set(key, c);
  }
  const ranked = [...counts.values()].sort((a, b) => b.n - a.n);
  if (!ranked.length || ranked[0].n < 2 || ranked[0].n === ranked[1]?.n)
    return null;
  return { from: ranked[0].from, to: ranked[0].to };
}

/** The service you usually catch for this trip on this kind of day (weekday or weekend), if any. */
export function usualService(
  history: TripRecord[],
  from: string,
  to: string,
  clock: Clock
): number | null {
  const counts = new Map<number, number>();
  for (const r of history) {
    if (
      r.dep === undefined ||
      norm(r.from) !== norm(from) ||
      norm(r.to) !== norm(to)
    )
      continue;
    if (dayClass(r.weekday) !== dayClass(clock.weekday)) continue;
    counts.set(r.dep, (counts.get(r.dep) ?? 0) + 1);
  }
  const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  if (!ranked.length || ranked[0][1] < 2 || ranked[0][1] === ranked[1]?.[1])
    return null;
  return ranked[0][0];
}

export interface WorksWarning {
  date: string;
  /** "Sat 12 Dec" */
  label: string;
  kind: 'coach' | 'longer' | 'none';
  /** Minutes longer than usual (0 when not known). */
  extra: number;
  /** What changes, without the date: "coach from Ballarat, about 14 min longer". */
  what: string;
  text: string;
}

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? s[Math.floor((s.length - 1) / 2)] : NaN;
};
const usesCoach = (j: Journey) =>
  [j.mode, ...changesOf(j).map((c) => c.mode)].some(
    (m) => m.toUpperCase() !== 'TRAIN'
  );

function addDays(date: string, n: number): { date: string; weekday: number } {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return {
    date: d.toISOString().slice(0, 10),
    weekday: (d.getUTCDay() + 6) % 7,
  };
}

function label(date: string): string {
  return new Date(`${date}T12:00:00Z`)
    .toLocaleDateString('en-AU', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC',
    })
    .replace(/,/g, '');
}

/**
 * What's different about this trip on the days ahead: coaches replacing
 * trains, a trip at least 15 minutes longer than usual, or no service where
 * there normally is one. "Usual" is the typical trip on days of the same
 * kind (weekday or weekend) in the same window that run by train.
 */
export function worksAhead(
  timetables: Timetable[],
  from: string,
  to: string,
  start: Clock,
  days = 14
): WorksWarning[] {
  const looked = Array.from({ length: days }, (_, i) =>
    lookAt(timetables, from, to, start, i)
  );
  return worksIn(looked, from);
}

/**
 * The same, one day at a time: `breathe()` runs between days (so the page
 * stays responsive) and returns false to stop, e.g. when the trip changed;
 * then the result is null.
 */
export async function worksAheadGently(
  timetables: Timetable[],
  from: string,
  to: string,
  start: Clock,
  days: number,
  breathe: () => Promise<boolean>
): Promise<WorksWarning[] | null> {
  const looked: Looked[] = [];
  for (let i = 0; i < days; i++) {
    if (!(await breathe())) return null;
    looked.push(lookAt(timetables, from, to, start, i));
  }
  return worksIn(looked, from);
}

type Looked = ReturnType<typeof lookAt>;

/** One day's journeys, how many by coach, and how long they usually take. */
function lookAt(
  timetables: Timetable[],
  from: string,
  to: string,
  start: Clock,
  i: number
) {
  const day = addDays(start.date, i);
  const list = journeysOn(timetables, from, to, { ...day, minutes: 0 });
  const coachShare = list.length
    ? list.filter(usesCoach).length / list.length
    : 0;
  return {
    ...day,
    list,
    coachShare,
    typical: median(list.map((j) => j.arr - j.dep)),
  };
}

/** Each day compared with the usual trip on the same kind of day. */
function worksIn(looked: Looked[], from: string): WorksWarning[] {
  const baseline = (weekday: number) => {
    const same = looked.filter(
      (d) => dayClass(d.weekday) === dayClass(weekday) && d.list.length
    );
    const byTrain = same.filter((d) => d.coachShare === 0);
    return {
      typical: median((byTrain.length ? byTrain : same).map((d) => d.typical)),
      byTrain: byTrain.length > 0,
      normallyRuns: same.length > 0,
    };
  };
  const out: WorksWarning[] = [];
  for (const d of looked) {
    const base = baseline(d.weekday);
    const extra = Number.isFinite(d.typical - base.typical)
      ? Math.max(0, Math.round(d.typical - base.typical))
      : 0;
    const when = label(d.date);
    if (!d.list.length) {
      if (base.normallyRuns)
        out.push(warning(d.date, when, 'none', 0, 'no services'));
      continue;
    }
    if (base.byTrain && d.coachShare > 0.5) {
      const j = d.list
        .filter(usesCoach)
        .sort((a, b) => a.arr - a.dep - (b.arr - b.dep))[0];
      const coachChange = changesOf(j).find(
        (c) => c.mode.toUpperCase() !== 'TRAIN'
      );
      const where =
        j.mode.toUpperCase() !== 'TRAIN'
          ? from
          : (coachChange?.station ?? from);
      const longer = extra >= 5 ? `, about ${extra} min longer` : '';
      out.push(
        warning(d.date, when, 'coach', extra, `coach from ${where}${longer}`)
      );
    } else if (extra >= 15) {
      out.push(
        warning(
          d.date,
          when,
          'longer',
          extra,
          `about ${extra} min longer than usual`
        )
      );
    }
  }
  return out;
}

function warning(
  date: string,
  when: string,
  kind: WorksWarning['kind'],
  extra: number,
  what: string
): WorksWarning {
  return { date, label: when, kind, extra, what, text: `${when}: ${what}` };
}

/** Joins days in a row with the same change: "Mon 30 Nov to Fri 4 Dec: coach from Ballarat". */
export function groupWarnings(warnings: WorksWarning[]): WorksWarning[] {
  const out: (WorksWarning & { last: string; lastLabel: string })[] = [];
  for (const w of warnings) {
    const prev = out.at(-1);
    if (prev && prev.what === w.what && addDays(prev.last, 1).date === w.date) {
      prev.last = w.date;
      prev.lastLabel = w.label;
      continue;
    }
    out.push({ ...w, last: w.date, lastLabel: w.label });
  }
  return out.map(({ last, lastLabel, ...w }) =>
    last === w.date
      ? w
      : { ...w, text: `${w.label} to ${lastLabel}: ${w.what}` }
  );
}
