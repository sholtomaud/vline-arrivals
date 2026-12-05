/**
 * Following a trip by GPS, on the phone. A position is matched to the
 * journey's path (its stops, with their timetabled times and coordinates):
 * the nearest point on the line between two stops says when the train was
 * timetabled to be there, and the difference from now is the delay. No DOM
 * here, so it is unit-tested with `node --test`.
 */
import type { Journey, PathPoint } from './eta-service.ts';

export interface Position {
  lat: number;
  lon: number;
}

export interface Live {
  /** Minutes late, from where you actually are (never negative). */
  delay: number;
  /** Minutes ahead of the timetable; more than a few means you're on an earlier service. */
  early: number;
  /** Arrival at your destination: timetabled arrival plus the delay. */
  eta: number;
  /** Minutes until then. */
  minutesLeft: number;
  /** The station you're nearest to. */
  near: string;
  /** Straight-line distance to your destination, in km. */
  kmToGo: number;
}

/** How far from the line a position can be and still count as on it. */
const ON_ROUTE_KM = 2.5;

export function distanceKm(a: Position, b: Position): number {
  const r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r;
  const dLon = (b.lon - a.lon) * r;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

const located = (p: PathPoint): p is PathPoint & Position =>
  p.lat !== undefined && p.lon !== undefined;

/** Nearest point on the segment a–b (flat-earth approximation, fine between stations). */
function project(pos: Position, a: Position, b: Position) {
  const kx = 111.32 * Math.cos(((a.lat + b.lat) / 2) * (Math.PI / 180));
  const ky = 110.57;
  const [ax, ay, bx, by, px, py] = [
    a.lon * kx,
    a.lat * ky,
    b.lon * kx,
    b.lat * ky,
    pos.lon * kx,
    pos.lat * ky,
  ];
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  const f = len2
    ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2))
    : 0;
  return { f, km: Math.hypot(px - (ax + f * dx), py - (ay + f * dy)) };
}

export function nearestStation(
  journey: Journey,
  pos: Position
): { name: string; km: number } | null {
  let best: { name: string; km: number } | null = null;
  for (const p of journey.path ?? []) {
    if (!located(p)) continue;
    const km = distanceKm(pos, p);
    if (!best || km < best.km) best = { name: p.name, km };
  }
  return best;
}

/**
 * Where you are on `journey` at `now` (minutes, service day), or null if the
 * journey has no coordinates or you're not on its line.
 */
export function follow(
  journey: Journey,
  pos: Position,
  now: number
): Live | null {
  const path = journey.path ?? [];
  let best: { km: number; t: number } | null = null;
  for (let i = 0; i + 1 < path.length; i++) {
    const a = path[i];
    const b = path[i + 1];
    if (!located(a) || !located(b)) continue;
    const { f, km } = project(pos, a, b);
    if (!best || km < best.km - 1e-9) best = { km, t: a.t + f * (b.t - a.t) };
  }
  if (!best || best.km > ON_ROUTE_KM) return null;
  const raw = Math.round(now - best.t);
  const delay = Math.max(0, raw);
  const eta = journey.arr + delay;
  const last = [...path].reverse().find(located);
  return {
    delay,
    early: Math.max(0, -raw),
    eta,
    minutesLeft: Math.round(eta - now),
    near: nearestStation(journey, pos)?.name ?? '',
    kmToGo: last ? distanceKm(pos, last) : NaN,
  };
}
