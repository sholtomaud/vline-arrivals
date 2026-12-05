/**
 * Favourite trips: up to three, one of which may be the trip the app opens
 * on. Kept in Settings on the phone. No DOM here, so it is unit-tested.
 */
import { norm } from './eta-service.ts';

export interface Favourite {
  from: string;
  to: string;
  /** The app opens on this trip (instead of your usual one for the time of day). */
  default?: boolean;
}

export const MAX_FAVOURITES = 3;

type Trip = { from: string; to: string };

const same = (a: Trip, b: Trip) =>
  norm(a.from) === norm(b.from) && norm(a.to) === norm(b.to);

/** What was saved, made safe: real trips only, no repeats, at most three. */
function clean(list: unknown): Favourite[] {
  const out: Favourite[] = [];
  for (const f of Array.isArray(list) ? list : []) {
    if (
      !f ||
      typeof f.from !== 'string' ||
      typeof f.to !== 'string' ||
      !f.from.trim() ||
      !f.to.trim() ||
      out.some((o) => same(o, f))
    )
      continue;
    out.push({
      from: f.from,
      to: f.to,
      ...(f.default === true ? { default: true } : {}),
    });
    if (out.length === MAX_FAVOURITES) break;
  }
  return out;
}

export function isFavourite(list: Favourite[] | undefined, trip: Trip) {
  return clean(list).some((f) => same(f, trip));
}

/** Save the trip, or unsave it if it is saved. A fourth is refused (`full`). */
export function toggleFavourite(
  list: Favourite[] | undefined,
  trip: Trip
): { list: Favourite[]; added: boolean; full: boolean } {
  const now = clean(list);
  if (now.some((f) => same(f, trip)))
    return {
      list: now.filter((f) => !same(f, trip)),
      added: false,
      full: false,
    };
  if (now.length >= MAX_FAVOURITES)
    return { list: now, added: false, full: true };
  return {
    list: [...now, { from: trip.from.trim(), to: trip.to.trim() }],
    added: true,
    full: false,
  };
}

export function removeFavourite(list: Favourite[] | undefined, i: number) {
  return clean(list).filter((_, k) => k !== i);
}

/** Make favourite `i` the one the app opens on; null: your usual trip instead. */
export function setDefault(list: Favourite[] | undefined, i: number | null) {
  return clean(list).map(({ from, to }, k) =>
    k === i ? { from, to, default: true } : { from, to }
  );
}

export function defaultFavourite(list: Favourite[] | undefined) {
  const f = clean(list).find((x) => x.default);
  return f ? { from: f.from, to: f.to } : undefined;
}

export function favourites(list: Favourite[] | undefined) {
  return clean(list);
}
