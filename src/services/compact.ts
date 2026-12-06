/**
 * Compact route files (format 2), written by scraper/compact.py: each
 * stopping pattern is stored once, with times in minutes after the first
 * departure, and each service is [pattern, first departure, calendar, kind].
 * Dates in order are {from, on}: one character a day from `from`, "1" when
 * the service runs. Expanded here into the plain tables the rest of the app
 * reads.
 */
import type { Service, Stop, Table } from './eta-service.ts';

type Dates = string[] | { from: string; on: string };

interface CompactTable extends Omit<Table, 'services' | 'calendars'> {
  calendars: Record<string, Dates>;
  patterns: Stop[][];
  kinds: [string, string | null][];
  services: [number, number, string, number][];
}

export interface CompactRoute {
  id: string;
  title: string;
  format: 2;
  tables: CompactTable[];
}

const DAY = 86_400_000;

function expandDates(dates: Dates): string[] {
  if (Array.isArray(dates)) return dates;
  const first = Date.parse(`${dates.from}T00:00:00Z`);
  const out: string[] = [];
  for (let i = 0; i < dates.on.length; i++) {
    if (dates.on[i] === '1')
      out.push(new Date(first + i * DAY).toISOString().slice(0, 10));
  }
  return out;
}

function expandTable(table: CompactTable): Table {
  const { patterns, kinds, services, calendars, ...rest } = table;
  const calendarsOut: Record<string, string[]> = {};
  for (const [id, dates] of Object.entries(calendars))
    calendarsOut[id] = expandDates(dates);
  return {
    ...rest,
    calendars: calendarsOut,
    services: services.map(([p, start, cal, k]): Service => {
      const [mode, note] = kinds[k];
      const stops = patterns[p].map(
        ([idx, arr, dep, ...more]) =>
          [
            idx,
            (arr as number) + start,
            (dep as number) + start,
            ...more,
          ] as Stop
      );
      return { mode, note, cal, stops };
    }),
  };
}

export function expandRoute(body: unknown): {
  id: string;
  title: string;
  tables: Table[];
} {
  const route = body as CompactRoute;
  return {
    id: route.id,
    title: route.title,
    tables: route.tables.map(expandTable),
  };
}

/** A downloaded route file's tables, whichever format it is in. */
export function routeTables(body: unknown): Table[] {
  const route = body as { format?: number; tables: Table[] };
  return route.format === 2 ? expandRoute(body).tables : route.tables;
}
