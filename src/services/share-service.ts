/**
 * "Share my ETA": a trip travels as a link, so no server is involved.
 *
 * The link carries what the sender's estimate was built from (stations, the
 * service day, when they pressed "departing now" and which scheduled
 * departure was assumed), plus the sender's ETA as a fallback. The
 * recipient's own app recalculates from its own timetables, offline if need
 * be. No DOM here, so it is unit-tested with `node --test`.
 */
import { formatTime, type Estimate } from './eta-service.ts';

export interface SharedTrip {
  from: string;
  to: string;
  /** Melbourne service day, YYYY-MM-DD. */
  date: string;
  /** Minutes after midnight when the sender pressed "departing now". */
  boardedAt: number;
  /** The scheduled departure the sender's app assumed. */
  dep: number;
  /** The sender's ETA, used if the recipient has no timetables yet. */
  eta: number;
  /** Optional first name of the sender. */
  name?: string;
}

const MINUTES = /^-?\d{1,4}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** The share link: the app's own address with the trip in the query string. */
export function tripUrl(base: string, trip: SharedTrip): string {
  const url = new URL(base);
  url.search = '';
  url.hash = '';
  const p = url.searchParams;
  p.set('trip', '1');
  p.set('from', trip.from);
  p.set('to', trip.to);
  p.set('d', trip.date);
  p.set('b', String(trip.boardedAt));
  p.set('s', String(trip.dep));
  p.set('e', String(trip.eta));
  if (trip.name) p.set('n', trip.name);
  return url.toString();
}

/** Reads a shared trip from a query string; null if it isn't one or is malformed. */
export function readTrip(query: Record<string, string>): SharedTrip | null {
  if (query.trip !== '1') return null;
  const { from, to, d, b, s, e, n } = query;
  if (!from || !to || !DATE.test(d ?? '')) return null;
  if (![b, s, e].every((v) => MINUTES.test(v ?? ''))) return null;
  const trip: SharedTrip = {
    from: from.slice(0, 60),
    to: to.slice(0, 60),
    date: d,
    boardedAt: Number(b),
    dep: Number(s),
    eta: Number(e),
  };
  const name = (n ?? '').trim().slice(0, 30);
  if (name) trip.name = name;
  return trip;
}

/** The message that goes with the link. */
export function shareText(
  from: string,
  to: string,
  est: Estimate,
  name?: string
): string {
  const j = est.journey;
  const who = name ? `${name} is` : "I'm";
  const late =
    est.delay > 0 ? `, running about ${est.delay} min late` : ', on time';
  const change = j.change
    ? ` (changing at ${j.change.station} to the ${j.change.mode.toLowerCase()})`
    : '';
  return (
    `🚆 ${who} on the ${formatTime(j.dep)} from ${from}${late}${change}. ` +
    `ETA ${to} ${formatTime(est.eta)}, all things being equal.`
  );
}

/** Builds the trip to share from an estimate. */
export function toShared(
  t: { from: string; home: string; date: string; boardedAt: number },
  est: Estimate,
  name?: string
): SharedTrip {
  return {
    from: t.from,
    to: t.home,
    date: t.date,
    boardedAt: t.boardedAt,
    dep: est.journey.dep,
    eta: est.eta,
    ...(name ? { name } : {}),
  };
}
