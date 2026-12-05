/**
 * Optional packs: groups of timetables (like Melbourne's Metro trains) that a
 * phone downloads only when it needs them. The index marks each entry's
 * `pack`; everything without one is always downloaded. No DOM here, so it is
 * unit-tested.
 */
import { norm, type IndexEntry } from './eta-service.ts';

/**
 * The entries to keep on the phone: everything not in a pack, plus the packs
 * asked for. With GTFS data, PDFs that won't be used (regular ones, and
 * temporary ones GTFS already covers) are left out.
 */
export function wantedEntries(entries: IndexEntry[], packs: string[]) {
  const hasGtfs = entries.some((e) => e.source === 'gtfs');
  return entries.filter(
    (e) =>
      !(hasGtfs && (e.fallback || e.superseded)) &&
      (!e.pack || packs.includes(e.pack))
  );
}

/** The packs these stations need: those only a pack's timetables stop at. */
export function packsFor(entries: IndexEntry[], stations: string[]): string[] {
  const always = new Set(
    entries.filter((e) => !e.pack).flatMap((e) => (e.stations ?? []).map(norm))
  );
  const out = new Set<string>();
  for (const s of stations) {
    const key = norm(s);
    if (!key || always.has(key)) continue;
    for (const e of entries)
      if (e.pack && (e.stations ?? []).some((x) => norm(x) === key))
        out.add(e.pack);
  }
  return [...out].sort();
}
