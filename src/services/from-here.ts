/**
 * Planning from where you are: the stops you can walk to, and the journeys
 * from them with the walk added. No DOM here, so it is unit-tested.
 *
 * Walking time is straight-line distance at the app's walking pace (80 m a
 * minute, plus 2 minutes to get going), as for walking changes.
 */
import {
  journeysAround,
  norm,
  type Clock,
  type Journey,
  type Timetable,
} from './eta-service.ts';

/** What "From" holds when you plan from your location. */
export const HERE = 'Your location';

/** Stops further than this aren't offered as a walk (about 15 minutes). */
export const REACH_M = 1200;
const M_PER_MIN = 80;
const EXTRA_MIN = 2;
/** At most this many nearby stops are searched from. */
const MAX_STOPS = 5;

export interface Position {
  lat: number;
  lon: number;
}

export interface NearStop {
  name: string;
  metres: number;
  minutes: number;
}

function metres(a: Position, b: [number, number]): number {
  const rad = Math.PI / 180;
  const x = (b[1] - a.lon) * rad * Math.cos(((a.lat + b[0]) / 2) * rad);
  const y = (b[0] - a.lat) * rad;
  return Math.hypot(x, y) * 6_371_000;
}

export const walkMinutes = (m: number) => Math.ceil(m / M_PER_MIN) + EXTRA_MIN;

/** The stops within walking reach, nearest first; and the nearest of all, for when none is. */
export function stopsNear(
  timetables: Timetable[],
  at: Position
): { stops: NearStop[]; nearest?: NearStop } {
  const best = new Map<string, NearStop>();
  for (const { tables } of timetables)
    for (const t of tables)
      t.coords?.forEach((c, i) => {
        if (!c) return;
        const name = t.stations[i];
        const d = metres(at, c);
        const key = norm(name);
        const known = best.get(key);
        if (!known || d < known.metres)
          best.set(key, { name, metres: d, minutes: walkMinutes(d) });
      });
  const all = [...best.values()].sort((a, b) => a.metres - b.metres);
  return {
    stops: all.filter((s) => s.metres <= REACH_M).slice(0, MAX_STOPS),
    nearest: all[0],
  };
}

const leave = (j: Journey) => j.dep - (j.walkStart?.minutes ?? 0);

/**
 * Journeys to `to` from the stops in reach, each with its walk (`walkStart`),
 * in the order you'd leave. A journey is kept only if no other lets you leave
 * at least as late and arrive at least as early.
 */
export function journeysFromHere(
  timetables: Timetable[],
  at: Position,
  to: string,
  clock: Clock
): Journey[] {
  const all: Journey[] = [];
  for (const stop of stopsNear(timetables, at).stops) {
    if (norm(stop.name) === norm(to)) continue;
    for (const j of journeysAround(timetables, stop.name, to, clock))
      all.push({
        ...j,
        walkStart: {
          to: stop.name,
          minutes: stop.minutes,
          metres: Math.round(stop.metres / 10) * 10,
        },
      });
  }
  const kept = all.filter(
    (a) =>
      !all.some(
        (b) =>
          b !== a &&
          leave(b) >= leave(a) &&
          b.arr <= a.arr &&
          (leave(b) > leave(a) || b.arr < a.arr)
      )
  );
  // Same leaving and arriving times from two stops: keep the nearer walk.
  const seen = new Set<string>();
  return kept
    .sort(
      (a, b) =>
        leave(a) - leave(b) ||
        a.arr - b.arr ||
        a.walkStart!.metres - b.walkStart!.metres
    )
    .filter((j) => {
      const k = `${leave(j)}|${j.arr}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
}
