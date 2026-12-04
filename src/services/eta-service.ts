/**
 * Works out when you'll get home from the parsed timetables. No DOM, so it is
 * unit-tested with `node --test`.
 *
 * Times are minutes after midnight of the service day (Melbourne time); a
 * service that runs past midnight keeps counting (00.15 → 1455).
 */

/** [stationIndex, arrive, depart, flag] — flag is e.g. "u" (pick up only). */
export type Stop = [number, number | null, number | null, string];

export interface Service {
  mode: string;
  note: string | null;
  stops: Stop[];
}

export interface Table {
  direction: { from: string; to: string; via: string | null } | null;
  dayLabel: string;
  days: { weekdays: number[]; publicHolidays: boolean; dates: string[] };
  stations: string[];
  services: Service[];
}

export interface IndexEntry {
  id: string;
  title: string;
  url: string;
  temporary: boolean;
  validFrom: string | null;
  validTo: string | null;
  sha256: string;
  stations?: string[];
}

export interface Timetable {
  entry: IndexEntry;
  tables: Table[];
}

export interface Journey {
  /** Scheduled departure from your station, in minutes (may be negative: yesterday's service). */
  dep: number;
  /** Scheduled arrival at your destination, in minutes. */
  arr: number;
  mode: string;
  note: string | null;
  source: string;
  temporary: boolean;
}

export interface Clock {
  /** YYYY-MM-DD in Melbourne. */
  date: string;
  /** 0 = Monday … 6 = Sunday. */
  weekday: number;
  /** Minutes after midnight, Melbourne. */
  minutes: number;
}

const ZONE = 'Australia/Melbourne';
const DAY = 24 * 60;

/** The date, weekday and time of day in Melbourne at `when`. */
export function melbourneClock(when: Date): Clock {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-AU', {
      timeZone: ZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      weekday: 'short',
      hourCycle: 'h23',
    })
      .formatToParts(when)
      .map((p) => [p.type, p.value])
  );
  const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    weekday: weekdays.indexOf(parts.weekday),
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
  };
}

function shiftDate(date: string, days: number): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export const norm = (name: string) =>
  name
    .toLowerCase()
    .replace(/\s+station$/, '')
    .replace(/[^a-z]/g, '');

/** "17:38", wrapping past midnight. */
export function formatTime(minutes: number): string {
  const m = ((Math.round(minutes) % DAY) + DAY) % DAY;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

function inForce(entry: IndexEntry, date: string): boolean {
  if (entry.validFrom && date < entry.validFrom) return false;
  if (entry.validTo && date > entry.validTo) return false;
  return true;
}

function runsOn(table: Table, date: string, weekday: number): boolean {
  if (table.days.dates.length) return table.days.dates.includes(date);
  return table.days.weekdays.includes(weekday);
}

/** Direct services from `from` to `to` in one table. */
export function journeysIn(
  table: Table,
  from: string,
  to: string
): Omit<Journey, 'source' | 'temporary'>[] {
  const a = table.stations.findIndex((s) => norm(s) === norm(from));
  const b = table.stations.findIndex((s) => norm(s) === norm(to));
  if (a < 0 || b < 0) return [];
  const out = [];
  for (const service of table.services) {
    const i = service.stops.findIndex((s) => s[0] === a);
    const j = service.stops.findIndex((s) => s[0] === b);
    if (i < 0 || j < 0 || i >= j) continue;
    const dep = service.stops[i][2] ?? service.stops[i][1];
    const arr = service.stops[j][1] ?? service.stops[j][2];
    if (dep == null || arr == null) continue;
    if (service.stops[i][3] === 'd' || service.stops[j][3] === 'u') continue; // can't board / alight
    out.push({ dep, arr, mode: service.mode, note: service.note });
  }
  return out;
}

/**
 * Every direct journey on the Melbourne service day `date`, sorted by
 * departure. A temporary timetable in force that covers the trip replaces
 * the regular ones, as V/Line intends.
 */
export function journeysOn(
  timetables: Timetable[],
  from: string,
  to: string,
  clock: Clock
): Journey[] {
  const collect = (temporary: boolean) => {
    const found: Journey[] = [];
    for (const { entry, tables } of timetables) {
      if (entry.temporary !== temporary || !inForce(entry, clock.date))
        continue;
      for (const table of tables) {
        if (!runsOn(table, clock.date, clock.weekday)) continue;
        for (const j of journeysIn(table, from, to)) {
          found.push({ ...j, source: entry.title, temporary });
        }
      }
    }
    return found;
  };
  const temp = collect(true);
  const list = temp.length ? temp : collect(false);
  const seen = new Set<string>();
  return list
    .filter((j) => {
      const key = `${j.dep}-${j.arr}`;
      return seen.has(key) ? false : (seen.add(key), true);
    })
    .sort((x, y) => x.dep - y.dep || x.arr - y.arr);
}

/** Today's journeys plus yesterday's late-running ones, on today's clock. */
export function journeysAround(
  timetables: Timetable[],
  from: string,
  to: string,
  clock: Clock
): Journey[] {
  const yesterday: Clock = {
    date: shiftDate(clock.date, -1),
    weekday: (clock.weekday + 6) % 7,
    minutes: clock.minutes + DAY,
  };
  const late = journeysOn(timetables, from, to, yesterday)
    .filter((j) => j.dep >= DAY - 180)
    .map((j) => ({ ...j, dep: j.dep - DAY, arr: j.arr - DAY }));
  return [...late, ...journeysOn(timetables, from, to, clock)];
}

/** The next few scheduled departures at or after now. */
export function upcoming(
  journeys: Journey[],
  now: number,
  count = 5
): Journey[] {
  return journeys.filter((j) => j.dep >= now).slice(0, count);
}

export interface Estimate {
  journey: Journey;
  /** Minutes late, assumed from the time you pressed the button. */
  delay: number;
  /** Estimated arrival (scheduled arrival + delay). */
  eta: number;
  /** When the button was pressed. */
  boardedAt: number;
}

/**
 * "I'm departing now": you are on the most recent scheduled departure at or
 * before now, and it is running late by however long ago that was. With
 * nothing in the last three hours, the next departure is taken as on time.
 */
export function departingNow(
  journeys: Journey[],
  now: number,
  lookback = 180
): Estimate | null {
  const previous = journeys
    .filter((j) => j.dep <= now && now - j.dep <= lookback)
    .at(-1);
  if (previous) {
    const delay = now - previous.dep;
    return {
      journey: previous,
      delay,
      eta: previous.arr + delay,
      boardedAt: now,
    };
  }
  const next = journeys.find((j) => j.dep > now);
  return next
    ? { journey: next, delay: 0, eta: next.arr, boardedAt: now }
    : null;
}

/** Stations across all timetables, for the pickers. */
export function allStations(entries: IndexEntry[]): string[] {
  const byKey = new Map<string, string>();
  for (const e of entries)
    for (const s of e.stations ?? [])
      if (!byKey.has(norm(s))) byKey.set(norm(s), s);
  return [...byKey.values()].sort((a, b) => a.localeCompare(b));
}
