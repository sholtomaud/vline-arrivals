/**
 * The networks the app covers (src/regions.json, bundled so the first open
 * works offline). A region has its own timetables, clock and last trip.
 * No DOM here, so it is unit-tested.
 */
import data from '../regions.json' with { type: 'json' };

export interface Region {
  id: string;
  name: string;
  /** For the header's region switcher. */
  short: string;
  network: string;
  timezone: string;
  /** [south, west, north, east] in degrees. */
  area: [number, number, number, number];
  /** Where its data is published, relative to the app. */
  data: string;
  /** Station picker groups by section: { Train: 'Train stations', … }. */
  labels: Record<string, string>;
  /** Who the timetables come from, as they ask to be credited. */
  credit: string;
  /** The trip shown on first open, if the region has an obvious one. */
  trip?: { from: string; to: string };
  gtfs?: string;
  routeTypes?: number[];
}

export const REGIONS = data.regions as unknown as Region[];

/** First open: the region whose time zone the phone is in; Victoria otherwise. */
export function guessRegion(regions: Region[], timeZone: string): Region {
  return regions.find((r) => r.timezone === timeZone) ?? regions[0];
}

/** The region whose area contains this point, if any. */
export function regionAt(regions: Region[], lat: number, lon: number) {
  return regions.find(
    ({ area: [s, w, n, e] }) => lat >= s && lat <= n && lon >= w && lon <= e
  );
}

/** The chosen region, or the guess when none was chosen (or it's gone). */
export function regionFor(
  regions: Region[],
  chosen: string | undefined,
  timeZone: string
): Region {
  return regions.find((r) => r.id === chosen) ?? guessRegion(regions, timeZone);
}

type Trip = { from: string; home: string };
type WithRegions = Trip & {
  region?: string;
  trips?: Record<string, Trip>;
};

/** Settings after moving to another region: this region's trip is kept for coming back. */
export function switchRegion<S extends WithRegions>(
  settings: S,
  from: string,
  to: string,
  regions: Region[]
): S {
  const trips = {
    ...settings.trips,
    [from]: { from: settings.from, home: settings.home },
  };
  const target = regions.find((r) => r.id === to);
  const next =
    trips[to] ??
    (target?.trip
      ? { from: target.trip.from, home: target.trip.to }
      : { from: '', home: '' });
  return { ...settings, region: to, trips, from: next.from, home: next.home };
}

/** A pre-filled GitHub issue asking for another network. */
export function addRegionUrl(): string {
  const url = new URL(
    'https://github.com/sholtomaud/vline-arrivals/issues/new'
  );
  url.searchParams.set('title', 'Add a region: ');
  url.searchParams.set(
    'body',
    [
      'Which network (city or state, and the operator)?',
      '',
      'Its GTFS feed (a link to the zip, or its page on mobilitydatabase.org), if you know it:',
      '',
      'Does it need an API key?',
    ].join('\n')
  );
  return url.toString();
}
