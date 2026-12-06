/**
 * Your choices for each optional pack (Metro trains, trams, ferries, …): just
 * the lines your trips use (the default), all of it, or off; which lines to
 * download; and what to say when a station you pick needs one. Metro keeps
 * the settings it always had (`metro`, `metroStations`); other packs use
 * `packModes` and `packStations`. No DOM here, so it is unit-tested.
 */
import { norm, type IndexEntry } from './eta-service.ts';
import { packLinesFor, packsFor } from './packs.ts';

export type PackMode = 'lines' | 'all' | 'off';

/** How a region names a pack (src/regions.json). */
export interface PackInfo {
  /** Settings' heading: "Trams (Melbourne)". */
  title: string;
  /** One line of it: "the tram line". */
  noun: string;
  /** All of it: "needs trams". */
  plural: string;
  /** Flat-feed regions: the GTFS route types the pack is built from. */
  routeTypes?: number[];
  /** Until chosen in Settings (otherwise 'lines'). */
  default?: PackMode;
  /** false: "All lines" isn't offered (too big, or too slow to search). */
  all?: boolean;
  /** Its entries are listed in packs/<pack>.json, not index.json (own-list.ts). */
  ownList?: boolean;
}

export interface PackSettings {
  metro?: PackMode;
  metroStations?: string[];
  packModes?: Record<string, PackMode>;
  packStations?: Record<string, string[]>;
}

export function packMode(
  s: PackSettings,
  pack: string,
  info?: PackInfo
): PackMode {
  const mode =
    (pack === 'metro' ? s.metro : s.packModes?.[pack]) ??
    info?.default ??
    'lines';
  return mode === 'all' && info?.all === false ? 'lines' : mode;
}

export function setPackMode<S extends PackSettings>(
  s: S,
  pack: string,
  mode: PackMode
): S {
  return pack === 'metro'
    ? { ...s, metro: mode }
    : { ...s, packModes: { ...s.packModes, [pack]: mode } };
}

function stationsFor(s: PackSettings, pack: string): string[] {
  return (pack === 'metro' ? s.metroStations : s.packStations?.[pack]) ?? [];
}

function withStations<S extends PackSettings>(
  s: S,
  pack: string,
  list: string[]
): S {
  return pack === 'metro'
    ? { ...s, metroStations: list }
    : { ...s, packStations: { ...s.packStations, [pack]: list } };
}

/** What to keep on the phone: whole packs, and single lines from the others. */
export function want(
  s: PackSettings,
  entries: IndexEntry[],
  info: Record<string, PackInfo> = {}
): { packs: string[]; lines: string[] } {
  const all = [
    ...new Set(entries.map((e) => e.pack).filter(Boolean)),
  ] as string[];
  const packs = all.filter((p) => packMode(s, p, info[p]) === 'all').sort();
  const lines = all
    .filter((p) => packMode(s, p, info[p]) === 'lines')
    .flatMap((p) =>
      packLinesFor(entries, stationsFor(s, p)).filter(
        (id) => entries.find((e) => e.id === id)?.pack === p
      )
    );
  return { packs, lines: [...new Set(lines)].sort() };
}

/**
 * Picking these stations: the packs only they need get their lines added
 * (download: true), unless that pack is off, which the note says instead.
 */
export function needs<S extends PackSettings>(
  s: S,
  entries: IndexEntry[],
  stations: string[],
  info: Record<string, PackInfo>
): { settings: S; note: string; download: boolean } {
  let settings = s;
  const added: string[] = [];
  for (const station of stations.filter(Boolean)) {
    for (const pack of packsFor(entries, [station])) {
      const mode = packMode(settings, pack, info[pack]);
      const name = info[pack] ?? { noun: pack, plural: pack, title: pack };
      if (mode === 'all') continue;
      if (mode === 'off')
        return {
          settings,
          note: `${station} needs ${name.plural}, which are turned off in Settings.`,
          download: false,
        };
      const known = stationsFor(settings, pack);
      if (known.some((k) => norm(k) === norm(station))) continue;
      settings = withStations(settings, pack, [...known, station]);
      const lines = packLinesFor(entries, [station]).length;
      added.push(
        `the ${name.noun} line${lines === 1 ? '' : 's'} for ${station}`
      );
    }
  }
  return {
    settings,
    note: added.length ? `Added ${added.join(' and ')}.` : '',
    download: added.length > 0,
  };
}
