/**
 * Works out when you'll get home from the parsed timetables. No DOM, so it is
 * unit-tested with `node --test`.
 *
 * Times are minutes after midnight of the service day (Melbourne time); a
 * service that runs past midnight keeps counting (00.15 → 1455).
 */

/** [stationIndex, arrive, depart, flag] — flag is e.g. "u" (pick up only). */
export type Stop = [number, number | null, number | null, string];

export interface Days {
  weekdays: number[];
  publicHolidays: boolean;
  dates: string[];
}

export interface Service {
  mode: string;
  note: string | null;
  stops: Stop[];
  /** The service's own days, when they differ from the table's. */
  days?: Days;
  dayLabel?: string;
  /** GTFS: the key of this service's dates in the table's `calendars`. */
  cal?: string;
}

export interface Table {
  direction: { from: string; to: string; via: string | null } | null;
  dayLabel: string;
  days: Days;
  stations: string[];
  services: Service[];
  /** GTFS: service calendar id → the dates (YYYY-MM-DD) it runs. */
  calendars?: Record<string, string[]>;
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
  /** Where the timetable came from: Victoria's GTFS feed, or a V/Line PDF. */
  source?: 'gtfs' | 'pdf';
  /** A regular PDF timetable, only used when there is no GTFS data. */
  fallback?: boolean;
  /** A temporary PDF timetable whose services GTFS already has. */
  superseded?: boolean;
}

export interface Timetable {
  entry: IndexEntry;
  tables: Table[];
}

export interface Change {
  station: string;
  /** Arrival of the first service at the change station. */
  arr: number;
  /** Departure of the connecting service. */
  dep: number;
  mode: string;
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
  /** Set when the trip needs one change, e.g. a train then a replacement coach. */
  change?: Change;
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

function runsOn(days: Days, date: string, weekday: number): boolean {
  if (days.dates.length) return days.dates.includes(date);
  return days.weekdays.includes(weekday);
}

type Leg = Omit<Journey, 'source' | 'temporary'>;

/** The services running on a day, each with its table. */
function running(tables: Table[], clock: Clock) {
  return tables.flatMap((table) =>
    table.services
      .filter((s) =>
        s.cal
          ? (table.calendars?.[s.cal]?.includes(clock.date) ?? false)
          : runsOn(s.days ?? table.days, clock.date, clock.weekday)
      )
      .map((service) => ({ table, service }))
  );
}

/** Direct services from `from` to `to`. */
function direct(
  items: { table: Table; service: Service }[],
  from: string,
  to: string
): Leg[] {
  const out: Leg[] = [];
  for (const { table, service } of items) {
    const a = table.stations.findIndex((s) => norm(s) === norm(from));
    const b = table.stations.findIndex((s) => norm(s) === norm(to));
    if (a < 0 || b < 0) continue;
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

/** Longest wait allowed at a change, in minutes. */
const MAX_WAIT = 90;

/**
 * Trips with one change: the first service from `from` to a station X, then
 * another from X to `to` leaving at or after the first arrives. For each
 * first service only the earliest arrival is kept.
 */
function withOneChange(
  items: { table: Table; service: Service }[],
  from: string,
  to: string
): Leg[] {
  const first: { dep: number; x: string; arr: number; s: Service }[] = [];
  const second: {
    x: string;
    dep: number;
    arr: number;
    s: Service;
    station: string;
  }[] = [];
  for (const { table, service } of items) {
    const names = service.stops.map((st) => norm(table.stations[st[0]]));
    const i = names.indexOf(norm(from));
    const j = names.indexOf(norm(to));
    if (i >= 0 && service.stops[i][3] !== 'd') {
      const dep = service.stops[i][2] ?? service.stops[i][1];
      for (let k = i + 1; k < service.stops.length && dep != null; k++) {
        if (k === j) break;
        const arr = service.stops[k][1] ?? service.stops[k][2];
        if (arr != null && service.stops[k][3] !== 'u')
          first.push({ dep, x: names[k], arr, s: service });
      }
    }
    if (j >= 0 && service.stops[j][3] !== 'u') {
      const arr = service.stops[j][1] ?? service.stops[j][2];
      for (let k = 0; k < j && arr != null; k++) {
        if (k === i) continue;
        const dep = service.stops[k][2] ?? service.stops[k][1];
        if (dep != null && service.stops[k][3] !== 'd') {
          second.push({
            x: names[k],
            dep,
            arr,
            s: service,
            station: table.stations[service.stops[k][0]],
          });
        }
      }
    }
  }
  const best = new Map<Service, Leg>();
  for (const a of first) {
    for (const b of second) {
      if (
        b.s === a.s ||
        b.x !== a.x ||
        b.dep < a.arr ||
        b.dep - a.arr > MAX_WAIT
      )
        continue;
      const prev = best.get(a.s);
      if (!prev || b.arr < prev.arr) {
        best.set(a.s, {
          dep: a.dep,
          arr: b.arr,
          mode: a.s.mode,
          note: a.s.note,
          change: {
            station: b.station,
            arr: a.arr,
            dep: b.dep,
            mode: b.s.mode,
          },
        });
      }
    }
  }
  return [...best.values()];
}

/** Does this timetable have both stations in tables running that day? */
function covers(t: Timetable, from: string, to: string, clock: Clock): boolean {
  const names = new Set(
    running(t.tables, clock).flatMap(({ table }) => table.stations.map(norm))
  );
  return names.has(norm(from)) && names.has(norm(to));
}

/**
 * Every journey on the Melbourne service day `date`, sorted by departure:
 * direct services, plus trips with one change that a direct service doesn't
 * beat. A temporary timetable in force that covers both stations replaces
 * the regular ones, as V/Line intends — even when it means changing to a
 * replacement coach.
 */
export function journeysOn(
  timetables: Timetable[],
  from: string,
  to: string,
  clock: Clock
): Journey[] {
  // With GTFS data, PDFs are only a fallback: regular ones are ignored, and a
  // temporary one only counts if GTFS doesn't already have its services.
  const inForceAll = timetables.filter((t) => inForce(t.entry, clock.date));
  const hasGtfs = timetables.some((t) => t.entry.source === 'gtfs');
  const inForceToday = hasGtfs
    ? inForceAll.filter(
        (t) =>
          t.entry.source === 'gtfs' ||
          (t.entry.temporary && !t.entry.superseded)
      )
    : inForceAll;
  const temporary = inForceToday.filter(
    (t) => t.entry.temporary && covers(t, from, to, clock)
  );
  const collect = (set: Timetable[]) =>
    set.flatMap(({ entry, tables }) => {
      const items = running(tables, clock);
      const legs = [
        ...direct(items, from, to),
        ...withOneChange(items, from, to),
      ];
      return legs.map((leg) => ({
        ...leg,
        source: entry.title,
        temporary: entry.temporary,
      }));
    });
  let list = temporary.length ? collect(temporary) : [];
  if (!list.length)
    list = collect(inForceToday.filter((t) => !t.entry.temporary));

  list.sort(
    (x, y) =>
      x.dep - y.dep || x.arr - y.arr || Number(!!x.change) - Number(!!y.change)
  );
  const seen = new Set<string>();
  const unique = list.filter((j) => {
    const key = `${j.dep}-${j.arr}`;
    return seen.has(key) ? false : (seen.add(key), true);
  });
  // Drop a trip with a change when a service leaving no earlier gets there no later.
  return unique.filter(
    (j) =>
      !j.change ||
      !unique.some(
        (k) =>
          k !== j &&
          k.dep >= j.dep &&
          k.arr <= j.arr &&
          (!k.change || k.arr < j.arr)
      )
  );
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
  // Official GTFS stop names when there are any; PDF names only as a fallback.
  const gtfs = entries.filter((e) => e.source === 'gtfs');
  if (gtfs.length) entries = gtfs;
  const byKey = new Map<string, string>();
  for (const e of entries)
    for (const s of e.stations ?? [])
      if (!byKey.has(norm(s))) byKey.set(norm(s), s);
  return [...byKey.values()].sort((a, b) => a.localeCompare(b));
}
