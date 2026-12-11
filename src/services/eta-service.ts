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
  /** sha256 of the compact copy in timetables-v2/, when there is one. */
  compact?: string;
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
  /** When the change is a short walk: the stop you get off at, and the minutes on foot. */
  walkFrom?: string;
  walk?: number;
  /** The optional pack the connecting service is from ("metro", "tram"). */
  pack?: string;
}

/** The words for a mode: "train", "light rail"; "service" if it's one we don't know. */
export function modeName(mode: string): string {
  const names: Record<string, string> = {
    TRAIN: 'train',
    COACH: 'coach',
    BUS: 'bus',
    TRAM: 'tram',
    LIGHT_RAIL: 'light rail',
    METRO: 'metro',
    FERRY: 'ferry',
    CABLE_CAR: 'cable car',
    FUNICULAR: 'funicular',
    MONORAIL: 'monorail',
    WALK: 'walk',
  };
  return names[mode.toUpperCase()] ?? 'service';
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
  /** The optional pack the first service is from ("metro", "tram"). */
  pack?: string;
  /** Planned from your location (from-here.ts): the walk to the first stop. */
  walkStart?: { to: string; minutes: number; metres: number };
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
  /** `from` and `to` as stop numbers (Network.keys). */
  f: number;
  t: number;
  dep: number;
  arr: number;
  trip: number;
  /** Can you get on at `from` / off at `to`? */
  board: boolean;
  alight: boolean;
  /** Getting on at `from` needs booking ahead. */
  book: boolean;
  platform?: string;
  /** Where it runs, for drawing a journey's path: its table and stop positions. */
  table: Table;
  ai: number;
  bi: number;
}

interface Network {
  connections: Connection[];
  /** Each trip's connections in order. */
  byTrip: Connection[][];
  trips: { mode: string; note: string | null; entry?: IndexEntry }[];
  names: Map<string, string>;
  /** Each stop's key (norm of its name), by stop number. */
  keys: string[];
  ids: Map<string, number>;
  /** By stop number: stops with other names close enough to walk to, and how many minutes. */
  walks: { to: number; minutes: number }[][];
}

/** How far a change may walk, and how fast (metres, metres a minute, minutes to find the stop). */
const WALK_MAX_M = 400;
const WALK_M_PER_MIN = 80;
const WALK_EXTRA_MIN = 2;

function metres(a: [number, number], b: [number, number]): number {
  const rad = Math.PI / 180;
  const x = (b[1] - a[1]) * rad * Math.cos(((a[0] + b[0]) / 2) * rad);
  const y = (b[0] - a[0]) * rad;
  return Math.hypot(x, y) * 6_371_000;
}

/** The last few sets of footpaths, by the stops they were worked out for. */
type Walks = Map<string, { to: string; minutes: number }[]>;
const footpathCache = new Map<string, Walks>();

/** Footpaths between differently named stops within WALK_MAX_M (from GTFS coordinates). */
function footpaths(coords: Map<string, [number, number]>) {
  const key = [...coords]
    .map(([name, [lat, lon]]) => `${name}@${lat},${lon}`)
    .sort()
    .join('|');
  const known = footpathCache.get(key);
  if (known) return known;
  const walks: Walks = new Map();
  // Sorted north to south, each stop is only compared with the stops within
  // about 400 m north-south of it (0.005 degrees or less).
  const list = [...coords].sort((x, y) => x[1][0] - y[1][0]);
  for (let i = 0; i < list.length; i++) {
    const [a, pa] = list[i];
    for (let k = i + 1; k < list.length; k++) {
      const [b, pb] = list[k];
      if (pb[0] - pa[0] > 0.005) break;
      const d = metres(pa, pb);
      if (d > WALK_MAX_M) continue;
      const minutes = Math.ceil(d / WALK_M_PER_MIN) + WALK_EXTRA_MIN;
      (walks.get(a) ?? walks.set(a, []).get(a)!).push({ to: b, minutes });
      (walks.get(b) ?? walks.set(b, []).get(b)!).push({ to: a, minutes });
    }
  }
  if (footpathCache.size >= 4)
    footpathCache.delete(footpathCache.keys().next().value!);
  footpathCache.set(key, walks);
  return walks;
}

function network(items: ReturnType<typeof running>, since = 0): Network {
  const connections: Connection[] = [];
  const byTrip: Connection[][] = [];
  const trips: Network['trips'] = [];
  const names = new Map<string, string>();
  const coords = new Map<string, [number, number]>();
  const ids = new Map<string, number>();
  const keys: string[] = [];
  const id = (key: string) => {
    let n = ids.get(key);
    if (n === undefined) {
      n = keys.push(key) - 1;
      ids.set(key, n);
    }
    return n;
  };
  // Each table's stop keys, worked out once rather than for every hop.
  const tableKeys = new Map<Table, string[]>();
  const keysOf = (table: Table) => {
    let k = tableKeys.get(table);
    if (!k) {
      k = table.stations.map(norm);
      tableKeys.set(table, k);
    }
    return k;
  };
  for (const { table, service, entry } of items) {
    const stationKeys = keysOf(table);
    table.coords?.forEach((c, i) => {
      const key = stationKeys[i];
      if (c && !coords.has(key)) coords.set(key, [c[0], c[1]]);
    });
    const trip =
      trips.push({ mode: service.mode, note: service.note, entry }) - 1;
    byTrip.push([]);
    const stops = service.stops;
    for (let k = 0; k + 1 < stops.length; k++) {
      const a = stops[k];
      const b = stops[k + 1];
      const dep = a[2] ?? a[1];
      const arr = b[1] ?? b[2];
      if (dep == null || arr == null || dep < since) continue;
      const from = table.stations[a[0]];
      const to = table.stations[b[0]];
      const fromKey = stationKeys[a[0]];
      const toKey = stationKeys[b[0]];
      if (!names.has(fromKey)) names.set(fromKey, from);
      if (!names.has(toKey)) names.set(toKey, to);
      const c: Connection = {
        from: fromKey,
        to: toKey,
        f: id(fromKey),
        t: id(toKey),
        dep,
        arr,
        trip,
        board: a[3] !== 'd',
        alight: b[3] !== 'u',
        book: a[3] === 'b',
        ...(a[4] ? { platform: a[4] } : {}),
        table,
        ai: a[0],
        bi: b[0],
      };
      connections.push(c);
      byTrip[trip].push(c);
    }
  }
  connections.sort((x, y) => x.dep - y.dep || x.arr - y.arr);
  const walks: Network['walks'] = keys.map(() => []);
  for (const [a, list] of footpaths(coords)) {
    const n = ids.get(a);
    if (n === undefined) continue;
    for (const w of list) {
      const m = ids.get(w.to);
      if (m !== undefined) walks[n].push({ to: m, minutes: w.minutes });
    }
  }
  return { connections, byTrip, trips, names, keys, ids, walks };
}

interface Ride {
  trip: number;
  board: Connection;
  alight: Connection;
  /** Walked to the stop this ride starts from, from another stop. */
  walkBefore?: { from: string; minutes: number };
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
  const a = net.ids.get(from);
  const b = net.ids.get(to);
  if (a === undefined || b === undefined) return null;
  const n = net.keys.length;
  const best = new Float64Array(n).fill(Infinity);
  best[a] = t0;
  const reachedBy = new Map<number, Ride>();
  // Stops reached on foot from where a ride got you (changes only, never the ends).
  const walkedFrom = new Map<number, { from: number; minutes: number }>();
  const boardedAt = new Map<number, Connection>();
  const conns = net.connections;
  // The first connection leaving at t0 or later (they are sorted by departure).
  let lo = 0;
  for (let hi = conns.length; lo < hi;) {
    const mid = (lo + hi) >> 1;
    if (conns[mid].dep < t0) lo = mid + 1;
    else hi = mid;
  }
  for (let i = lo; i < conns.length; i++) {
    const c: Connection = conns[i];
    if (best[b] <= c.dep) break;
    let boarded = boardedAt.get(c.trip);
    if (!boarded) {
      if (!c.board || best[c.f] > c.dep) continue;
      boarded = c;
      boardedAt.set(c.trip, c);
    }
    if (c.alight && c.arr < best[c.t] && c.t !== a) {
      best[c.t] = c.arr;
      walkedFrom.delete(c.t);
      reachedBy.set(c.t, { trip: c.trip, board: boarded, alight: c });
      const near: { to: number; minutes: number }[] = net.walks[c.t];
      for (const w of near) {
        const on: number = c.arr + w.minutes;
        if (w.to === a || w.to === b) continue;
        if (on < best[w.to]) {
          best[w.to] = on;
          reachedBy.delete(w.to);
          walkedFrom.set(w.to, { from: c.t, minutes: w.minutes });
        }
      }
    }
  }
  if (!reachedBy.has(b)) return null;
  const rides: Ride[] = [];
  for (let at = b, guard = 0; at !== a && guard < 20; guard++) {
    const ride = reachedBy.get(at);
    if (!ride) return null;
    rides.unshift(ride);
    at = ride.board.f;
    const walk = walkedFrom.get(at);
    if (walk) {
      ride.walkBefore = { from: net.keys[walk.from], minutes: walk.minutes };
      at = walk.from;
    }
  }
  return rides;
}

/** A stop of a table at a time, with its coordinates when known. */
function point(table: Table, idx: number, t: number): PathPoint {
  const c = table.coords?.[idx];
  return c
    ? { name: table.stations[idx], t, lat: c[0], lon: c[1] }
    : { name: table.stations[idx], t };
}

/** Every journey from `from` to `to` among these services, best first per departure. */
function search(net: Network, from: string, to: string): Journey[] {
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
      ...(net.trips[r.trip].entry?.pack
        ? { pack: net.trips[r.trip].entry!.pack }
        : {}),
      ...(r.walkBefore
        ? {
            walkFrom: net.names.get(r.walkBefore.from) ?? r.walkBefore.from,
            walk: r.walkBefore.minutes,
          }
        : {}),
    }));
    const path: PathPoint[] = [];
    for (const r of rides) {
      const conns = net.byTrip[r.trip];
      const i = conns.indexOf(r.board);
      const k = conns.indexOf(r.alight);
      const start = point(r.board.table, r.board.ai, r.board.dep);
      if (!path.length || path[path.length - 1].name !== start.name)
        path.push(start);
      for (const c of conns.slice(i, k + 1))
        path.push(point(c.table, c.bi, c.arr));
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
      ...(first.entry?.pack ? { pack: first.entry.pack } : {}),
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
/** The day's network for these timetables, built once and kept for the next search. */
const networks = new WeakMap<Timetable[], Map<string, Network>>();
function networkFor(
  timetables: Timetable[],
  key: string,
  build: () => Network
): Network {
  const kept = networks.get(timetables) ?? new Map<string, Network>();
  networks.set(timetables, kept);
  let net = kept.get(key);
  if (!net) {
    net = build();
    // A few days (today, yesterday, a temporary set) at most.
    if (kept.size >= 4) kept.delete(kept.keys().next().value!);
    kept.set(key, net);
  }
  return net;
}

export function journeysOn(
  timetables: Timetable[],
  from: string,
  to: string,
  clock: Clock,
  /** Only journeys leaving at or after this (minutes), so earlier hops need not be searched. */
  since = 0
): Journey[] {
  const key = `${clock.date}|${clock.weekday}|${since}|${norm(from)}|${norm(to)}`;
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
  const day = `${clock.date}|${clock.weekday}|${since}`;
  let list = temporary.length
    ? search(
        networkFor(
          timetables,
          `${day}|${temporary.map((t) => t.entry.id)}`,
          () => network(items(temporary), since)
        ),
        from,
        to
      )
    : [];
  if (!list.length)
    list = search(
      networkFor(timetables, day, () =>
        network(items(usable.filter((t) => !t.entry.temporary)), since)
      ),
      from,
      to
    );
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
  const late = journeysOn(timetables, from, to, yesterday, DAY - 180).map(
    (j) => ({ ...j, dep: j.dep - DAY, arr: j.arr - DAY })
  );
  return [...late, ...journeysOn(timetables, from, to, clock)];
}

/** The next few scheduled departures at or after now. */
export function upcoming(
  journeys: Journey[],
  now: number,
  count = 5
): Journey[] {
  // From your location, you must also be able to walk to the first stop in time.
  return journeys
    .filter((j) => j.dep - (j.walkStart?.minutes ?? 0) >= now)
    .slice(0, count);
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

/** Fallback group names for other modes, where a region doesn't name them. */
const MODE_LABELS: Record<string, string> = {
  Tram: 'Tram stops',
  'Light Rail': 'Light rail stops',
  Ferry: 'Ferry wharves',
  Bus: 'Bus stops',
};

/** The order groups are listed in (and the first one a station is in wins). */
const GROUP_ORDER = [
  'Train',
  'Metro',
  'Tram',
  'Light Rail',
  'Ferry',
  'Bus',
  'Coach',
];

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
  // Each entry's group from its section; anything else counts as Train.
  const groups = new Map<string, Map<string, string>>(
    GROUP_ORDER.map((g) => [g, new Map()])
  );
  for (const e of gtfs) {
    const section = GROUP_ORDER.find((g) => e.sections?.includes(g)) ?? 'Train';
    const target = groups.get(section)!;
    for (const s of e.stations ?? [])
      if (!target.has(norm(s))) target.set(norm(s), s);
  }
  // Each station once, in the first group it's in.
  const seen = new Set<string>();
  const out: StationOption[] = [];
  for (const g of GROUP_ORDER) {
    const names = groups.get(g)!;
    const group =
      labels[g] ?? VLINE_LABELS[g] ?? MODE_LABELS[g] ?? `${g} stops`;
    const keep = [...names].filter(([key]) => !seen.has(key));
    for (const [key] of keep) seen.add(key);
    out.push(
      ...sorted(keep.map(([, name]) => name)).map((name) => ({ name, group }))
    );
  }
  return out;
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
    return cs[0].walkFrom
      ? `walking ${cs[0].walk} min from ${cs[0].walkFrom} to ${cs[0].station} for the ${modeName(cs[0].mode)}`
      : `changing at ${cs[0].station} to the ${modeName(cs[0].mode)}`;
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
