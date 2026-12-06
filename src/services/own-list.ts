/**
 * Packs with their own list (Victoria's buses): their index entries are kept
 * out of index.json, which every phone downloads, in `packs/<pack>.json`
 * ({stops: [names], timetables: [entries with stations as numbers]}, see
 * scraper/catalogue.py). A phone fetches the list only when the pack isn't
 * turned off. No DOM here, so it is unit-tested.
 */
import type { IndexEntry } from './eta-service.ts';
import { packMode, type PackInfo, type PackSettings } from './pack-choices.ts';

export interface OwnList {
  stops: string[];
  timetables: (Partial<Omit<IndexEntry, 'stations'>> & {
    stations: number[];
  })[];
}

/** The packs whose own lists this phone needs: those listed apart that aren't off. */
export function listsWanted(
  s: PackSettings,
  packs: Record<string, { routes: number; catalogue?: string }>,
  info: Record<string, PackInfo>
): string[] {
  return Object.keys(packs)
    .filter((p) => packs[p].catalogue && packMode(s, p, info[p]) !== 'off')
    .sort();
}

export function expandList(list: OwnList): IndexEntry[] {
  return list.timetables.map(
    (e) =>
      ({
        ...e,
        stations: e.stations.map((i) => list.stops[i]),
      }) as IndexEntry
  );
}
