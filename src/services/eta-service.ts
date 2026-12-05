/**
 * Works out when you'll get home from the parsed timetables. No DOM, so it is
 * unit-tested with `node --test`.
 *
 * Times are minutes after midnight of the service day (Melbourne time); a
 * service that runs past midnight keeps counting (00.15 → 1455).
 */

/**
 * [stationIndex, arrive, depart, flag, platform?]. Flag: "u" pick up only,
 * "d" set down only, "b" book or phone ahead to board; "" otherwise.
 */
export type Stop = [number, number | null, number | null, string, string?];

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
  /** GTFS: [lat, lon] of each station, in the same order as `stations`. */
  coords?: ([number, number] | null)[];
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
  /** For GTFS routes, the mode: ['Train'] or ['Coach']. */
  sections?: string[];
  /** Where the timetable came from: Victoria's GTFS feed, or a V/Line PDF. */
  source?: 'gtfs' | 'pdf';
  /** A regular PDF timetable, only used when there is no GTFS data. */
  fallback?: boolean;
  /** A temporary PDF timetable whose services GTFS already has. */
  superseded?: boolean;
  /** An optional pack (e.g. 'metro'), downloaded only when needed (see packs.ts). */
  pack?: string;
}

export interface Timetable {
  entry: IndexEntry;
  tables: Table[];
}

export interface Change {
  station: string;
  /** The timetable (route) of the service changed to. */
  source?: string;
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
  /** The first change, when the trip needs any (e.g. a train then a replacement coach). */
  change?: Change;
  /** Every change, in order. */
  changes?: Change[];
  /** The platform it leaves from, when the timetable says. */
  platform?: string;
  /** A service on the way must be booked (or phoned) ahead. */
  booking?: boolean;
  /** Every stop on the way, with its time and (GTFS) coordinates, for following it by GPS. */
  path?: PathPoint[];
}

export interface PathPoint {
  name: string;
  /** Timetabled time there (minutes). */
  t: number;
  lat?: number;
  lon?: number;
}

export interface Clock {
  /** YYYY-MM-DD in Melbourne. */
  date: string;
  /** 0 = Monday … 6 = Sunday. */
  weekday: number;
  /** Minutes after midnight, Melbourne. */
  minutes: number;
}

let ZONE = 'Australia/Melbourne';

/** The region's time zone: every clock in the app follows it (see regions.ts). */
export function setZone(timeZone: string) {
  ZONE = timeZone;
}

export function currentZone(): string {
  return ZONE;
}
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

/** The services running on a day, each with its table and timetable. */
function running(tables: Table[], clock: Clock, entry?: IndexEntry) {
  return tables.flatMap((table) =>
    table.services
      .filter((s) =>
        s.cal
          ? (table.calendars?.[s.cal]?.includes(clock.date) ?? false)
          : runsOn(s.days ?? table.days, clock.date, clock.weekday)
      )
      .map((service) => ({ table, service, entry }))
  );
}

/** One hop of one service between consecutive stops. */
interface Connection {
  from: string;
  to: string;
  dep: number;
  arr: number;
  trip: number;
  /** Can you get on at `from` / off at `to`? */
  board: boolean;
  alight: boolean;
  /** Getting on at `from` needs booking ahead. */
  book: boolean;
  platform?: string;
  fromPt: PathPoint;
  toPt: PathPoint;
}

interface Network {
  connections: Connection[];
  /** Each trip's connections in order. */
  byTrip: Connection[][];
  trips: { mode: string; note: string | null; entry?: IndexEntry }[];
  names: Map<string, string>;
}

function network(items: ReturnType<typeof running>): Network {
  const connections: Connection[] = [];
  const byTrip: Connection[][] = [];
  const trips: Network['trips'] = [];
  const names = new Map<string, string>();
  for (const { table, service, entry } of items) {
    const trip =
      trips.push({ mode: service.mode, note: service.note, entry }) - 1;
    byTrip.push([]);
    const stops = service.stops;
    const point = (idx: number, t: number): PathPoint => {
      const c = table.coords?.[idx];
      return c
        ? { name: table.stations[idx], t, lat: c[0], lon: c[1] }
        : { name: table.stations[idx], t };
    };
    for (let k = 0; k + 1 < stops.length; k++) {
      const a = stops[k];
      const b = stops[k + 1];
      const dep = a[2] ?? a[1];
      const arr = b[1] ?? b[2];
      if (dep == null || arr == null) continue;
      const from = table.stations[a[0]];
      const to = table.stations[b[0]];
      if (!names.has(norm(from))) names.set(norm(from), from);
      if (!names.has(norm(to))) names.set(norm(to), to);
      const c: Connection = {
        from: norm(from),
        to: norm(to),
        dep,
        arr,
        trip,
        board: a[3] !== 'd',
        alight: b[3] !== 'u',
        book: a[3] === 'b',
        ...(a[4] ? { platform: a[4] } : {}),
        fromPt: point(a[0], dep),
        toPt: point(b[0], arr),
      };
      connections.push(c);
      byTrip[trip].push(c);
    }
  }
  connections.sort((x, y) => x.dep - y.dep || x.arr - y.arr);
  return { connections, byTrip, trips, names };
}

interface Ride {
  trip: number;
  board: Connection;
  alight: Connection;
}

/**
 * Earliest arrival at `to` leaving `from` at `t0` or later (connection scan):
 * any number of changes, a change needs only to arrive by the time the next
 * service leaves, and pick-up/set-down only stops are respected. Returns the
 * rides taken, first to last.
 */
function earliest(
  net: Network,
  from: string,
  to: string,
  t0: number
): Ride[] | null {
  const best = new Map<string, number>([[from, t0]]);
  const reachedBy = new Map<string, Ride>();
  const boardedAt = new Map<number, Connection>();
  for (const c of net.connections) {
    if (c.dep < t0) continue;
    if ((best.get(to) ?? Infinity) <= c.dep) break;
    if (!boardedAt.has(c.trip)) {
      if (!c.board || (best.get(c.from) ?? Infinity) > c.dep) continue;
      boardedAt.set(c.trip, c);
    }
    if (c.alight && c.arr < (best.get(c.to) ?? Infinity) && c.to !== from) {
      best.set(c.to, c.arr);
      reachedBy.set(c.to, {
        trip: c.trip,
        board: boardedAt.get(c.trip)!,
        alight: c,
      });
    }
  }
  if (!reachedBy.has(to)) return null;
  const rides: Ride[] = [];
  for (let at = to, guard = 0; at !== from && guard < 20; guard++) {
    const ride = reachedBy.get(at);
    if (!ride) return null;
    rides.unshift(ride);
    at = ride.board.from;
  }
  return rides;
}

/** Every journey from `from` to `to` among these services, best first per departure. */
function search(
  items: ReturnType<typeof running>,
  from: string,
  to: string
): Journey[] {
  const net = network(items);
  const a = norm(from);
  const b = norm(to);
  if (a === b) return [];
  const starts = [
    ...new Set(
      net.connections.filter((c) => c.from === a && c.board).map((c) => c.dep)
    ),
  ];
  const out: Journey[] = [];
  for (const t0 of starts) {
    const rides = earliest(net, a, b, t0);
    if (!rides) continue;
    const first = net.trips[rides[0].trip];
    const changes: Change[] = rides.slice(1).map((r, i) => ({
      station: net.names.get(r.board.from) ?? r.board.from,
      arr: rides[i].alight.arr,
      dep: r.board.dep,
      mode: net.trips[r.trip].mode,
      source: net.trips[r.trip].entry?.title,
    }));
    const path: PathPoint[] = [];
    for (const r of rides) {
      const conns = net.byTrip[r.trip];
      const i = conns.indexOf(r.board);
      const k = conns.indexOf(r.alight);
      if (!path.length || path[path.length - 1].name !== r.board.fromPt.name)
        path.push(r.board.fromPt);
      for (const c of conns.slice(i, k + 1)) path.push(c.toPt);
    }
    out.push({
      dep: rides[0].board.dep,
      arr: rides[rides.length - 1].alight.arr,
      mode: first.mode,
      note: first.note,
      path,
      ...(rides[0].board.platform ? { platform: rides[0].board.platform } : {}),
      ...(rides.some((r) => r.board.book) ? { booking: true } : {}),
      source: first.entry?.title ?? '',
      temporary: rides.some((r) => net.trips[r.trip].entry?.temporary ?? false),
      ...(changes.length ? { change: changes[0], changes } : {}),
    });
  }
  // One journey per departure and arrival: the one with fewest changes.
  const unique = new Map<string, Journey>();
  for (const j of out) {
    const key = `${j.dep}-${j.arr}`;
    const prev = unique.get(key);
    if (!prev || (j.changes?.length ?? 0) < (prev.changes?.length ?? 0))
      unique.set(key, j);
  }
  // An extra change has to be worth it: not just leaving a few minutes later
  // (a frequent Metro train to catch the same V/Line one further on).
  const changesIn = (j: Journey) => j.changes?.length ?? 0;
  const all = [...unique.values()];
  const list = all.filter(
    (j) =>
      !all.some(
        (k) =>
          changesIn(k) < changesIn(j) &&
          k.arr <= j.arr &&
          j.dep - k.dep <= CHANGE_WORTH
      )
  );
  // Keep a journey only if nothing leaving no earlier gets there no later.
  return list
    .filter(
      (j) =>
        !list.some(
          (k) =>
            k !== j &&
            k.dep >= j.dep &&
            k.arr <= j.arr &&
            (k.dep > j.dep || k.arr < j.arr)
        )
    )
    .sort((x, y) => x.dep - y.dep || x.arr - y.arr);
}

/** Minutes later you must be able to leave to make an extra change worth it. */
const CHANGE_WORTH = 10;

/** Does this timetable have both stations in tables running that day? */
function covers(t: Timetable, from: string, to: string, clock: Clock): boolean {
  const names = new Set(
    running(t.tables, clock).flatMap(({ table }) => table.stations.map(norm))
  );
  return names.has(norm(from)) && names.has(norm(to));
}

const cache = new WeakMap<Timetable[], Map<string, Journey[]>>();

/**
 * Every journey on the Melbourne service day `clock.date`, sorted by
 * departure, with as many changes as it takes (a train then a replacement
 * coach, say). A journey is kept only if no later departure arrives as early.
 * With GTFS data, PDFs are only a fallback: regular ones are ignored, and a
 * temporary one counts only if GTFS doesn't already have its services. A
 * temporary timetable in force that covers both stations replaces the
 * regular ones, as V/Line intends.
 */
export function journeysOn(
  timetables: Timetable[],
  from: string,
  to: string,
  clock: Clock
): Journey[] {
  const key = `${clock.date}|${clock.weekday}|${norm(from)}|${norm(to)}`;
  const memo = cache.get(timetables) ?? new Map<string, Journey[]>();
  cache.set(timetables, memo);
  const hit = memo.get(key);
  if (hit) return hit;

  const inForceAll = timetables.filter((t) => inForce(t.entry, clock.date));
  const hasGtfs = timetables.some((t) => t.entry.source === 'gtfs');
  const usable = hasGtfs
    ? inForceAll.filter(
        (t) =>
          t.entry.source === 'gtfs' ||
          (t.entry.temporary && !t.entry.superseded)
      )
    : inForceAll;
  const items = (set: Timetable[]) =>
    set.flatMap((t) => running(t.tables, clock, t.entry));
  const temporary = usable.filter(
    (t) => t.entry.temporary && covers(t, from, to, clock)
  );
  let list = temporary.length ? search(items(temporary), from, to) : [];
  if (!list.length)
    list = search(items(usable.filter((t) => !t.entry.temporary)), from, to);
  memo.set(key, list);
  return list;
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

export interface StationOption {
  name: string;
  group: string;
}

/**
 * Station names for the pickers, grouped by network: V/Line train stations
 * first, then stops only coaches serve. Without GTFS data, the PDF names as
 * one group.
 */
const VLINE_LABELS: Record<string, string> = {
  Train: 'V/Line train stations',
  Metro: 'Metro train stations',
  Coach: 'V/Line coach stops',
};

export function stationGroups(
  entries: IndexEntry[],
  labels: Record<string, string> = VLINE_LABELS
): StationOption[] {
  const gtfs = entries.filter((e) => e.source === 'gtfs');
  const sorted = (names: Iterable<string>) =>
    [...names].sort((a, b) => a.localeCompare(b));
  if (!gtfs.length) {
    return sorted(new Set(allStations(entries))).map((name) => ({
      name,
      group: 'Stations',
    }));
  }
  const train = new Map<string, string>();
  const metro = new Map<string, string>();
  const coach = new Map<string, string>();
  for (const e of gtfs) {
    const target = e.sections?.includes('Coach')
      ? coach
      : e.sections?.includes('Metro')
        ? metro
        : train;
    for (const s of e.stations ?? [])
      if (!target.has(norm(s))) target.set(norm(s), s);
  }
  // Each station once, in the first group it's in: V/Line train, Metro, coach.
  for (const key of train.keys()) {
    metro.delete(key);
    coach.delete(key);
  }
  for (const key of metro.keys()) coach.delete(key);
  return [
    ...sorted(train.values()).map((name) => ({
      name,
      group: labels.Train ?? VLINE_LABELS.Train,
    })),
    ...sorted(metro.values()).map((name) => ({
      name,
      group: labels.Metro ?? VLINE_LABELS.Metro,
    })),
    ...sorted(coach.values()).map((name) => ({
      name,
      group: labels.Coach ?? VLINE_LABELS.Coach,
    })),
  ];
}

/** Type-ahead matches: names starting with the text, then a word starting with it, then containing it. */
export function matchStations(
  options: StationOption[],
  text: string
): StationOption[] {
  const q = text.trim().toLowerCase();
  if (!q) return options;
  const rank = (name: string) => {
    const n = name.toLowerCase();
    if (n.startsWith(q)) return 0;
    if (n.split(/[\s,/-]+/).some((w) => w.startsWith(q))) return 1;
    return n.includes(q) ? 2 : 3;
  };
  return options
    .map((o) => ({ o, r: rank(o.name) }))
    .filter((x) => x.r < 3)
    .sort((a, b) => a.r - b.r || a.o.name.localeCompare(b.o.name))
    .map((x) => x.o);
}

/** A journey's changes, in order. */
export function changesOf(j: Journey): Change[] {
  return j.changes ?? (j.change ? [j.change] : []);
}

/** "changing at Ballarat to the coach", "changing at Melton and Ballarat"; '' if direct. */
export function changesInBrief(j: Journey): string {
  const cs = changesOf(j);
  if (!cs.length) return '';
  if (cs.length === 1)
    return `changing at ${cs[0].station} to the ${cs[0].mode.toLowerCase()}`;
  const places = cs.map((c) => c.station);
  return `changing at ${places.slice(0, -1).join(', ')} and ${places.at(-1)}`;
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
