/**
 * Keeps the timetables and your defaults in the browser.
 *
 * - Defaults (departure station, home station) live in localStorage, so they
 *   are there synchronously on load, and are mirrored into IndexedDB.
 * - Timetables live in IndexedDB. `sync()` reads the small data/index.json
 *   published with the site and downloads only timetables whose PDF hash has
 *   changed, so the app keeps working offline with the last copy. When the
 *   index's overall hash matches the one stored, nothing else is fetched.
 */
import type { IndexEntry, Timetable } from './eta-service.ts';
import { wantedEntries } from './packs.ts';
import { routeTables } from './compact.ts';
import { expandList, type OwnList } from './own-list.ts';
import type { Favourite } from './favourites.ts';
import type { SharedTrip } from './share-service.ts';
import type { TripRecord } from './commute.ts';

const DB = 'vline-arrivals';
const SETTINGS_KEY = 'vline-arrivals:settings';
const TRIP_KEY = 'vline-arrivals:trip';
const SHARED_KEY = 'vline-arrivals:shared';
const HISTORY_KEY = 'vline-arrivals:history';

export interface Settings {
  from: string;
  home: string;
  /** Optional first name, shown in ETAs you share. */
  name?: string;
  /** Who to text when you leave, and their mobile number. */
  contactName?: string;
  contactTel?: string;
  /** Add a live link to messages you send (off: just the text). */
  includeLink?: boolean;
  /** "eta" (default): "Leaving now 🚆 ETA …"; "pickup": "Pick me up at … station at …". */
  message?: 'eta' | 'pickup';
  /** While following by GPS, alarm before your stop (default on) and how many minutes before. */
  alarm?: boolean;
  alarmMinutes?: number;
  /** Up to three saved trips; one may be the trip the app opens on. */
  favourites?: Favourite[];
  /** Metro trains: just the lines your trips use (the default), all of them, or none. */
  metro?: 'lines' | 'all' | 'off';
  /** Metro stations you've picked, whose lines are kept on the phone. */
  metroStations?: string[];
  /** The same for other packs (trams, ferries, …), by pack (pack-choices.ts). */
  packModes?: Record<string, 'lines' | 'all' | 'off'>;
  packStations?: Record<string, string[]>;
  /** The chosen region (regions.ts); unset: guessed from the phone's time zone. */
  region?: string;
  /** You chose the region (or GPS found it); until then the app asks on first open. */
  regionConfirmed?: boolean;
  /** Each other region's last trip, for coming back to it. */
  trips?: Record<string, { from: string; home: string }>;
}

export const DEFAULT_SETTINGS: Settings = {
  from: 'Southern Cross',
  home: 'Wendouree',
};

/** The region whose timetables are in use (see regions.ts): its data path and database. */
let REGION = { id: 'vic', data: 'data/' };

export function setDataRegion(id: string, data: string) {
  REGION = { id, data };
}

/** Victoria keeps the original database; other regions have their own. */
function regionDb(): string {
  return REGION.id === 'vic' ? DB : `${DB}-${REGION.id}`;
}

function open(name: string): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(name, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore('timetables', { keyPath: 'entry.id' });
      req.result.createObjectStore('meta');
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

/** A transaction on the region's database, or on `name` (settings live in the main one). */
function tx<T>(
  store: string,
  mode: IDBTransactionMode,
  fn: (s: IDBObjectStore) => IDBRequest<T> | void,
  name = regionDb()
): Promise<T> {
  return open(name).then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const t = db.transaction(store, mode);
        const req = fn(t.objectStore(store));
        t.oncomplete = () => {
          db.close();
          resolve(req ? req.result : (undefined as T));
        };
        t.onerror = () => reject(t.error);
      })
  );
}

export function loadSettings(): Settings {
  try {
    return {
      ...DEFAULT_SETTINGS,
      ...JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}'),
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export async function saveSettings(settings: Settings): Promise<void> {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    /* private mode: IndexedDB copy below still works */
  }
  await tx('meta', 'readwrite', (s) => s.put(settings, 'settings'), DB).catch(
    () => {}
  );
}

/** Restores defaults from IndexedDB if localStorage was cleared. */
export async function recoverSettings(): Promise<Settings | null> {
  if (localStorage.getItem(SETTINGS_KEY)) return null;
  const saved = await tx<Settings | undefined>(
    'meta',
    'readonly',
    (s) => s.get('settings'),
    DB
  ).catch(() => undefined);
  if (!saved) return null;
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(saved));
  return saved;
}

/** The trip you said you'd boarded, kept until you clear it. */
export interface SavedTrip {
  from: string;
  home: string;
  date: string;
  boardedAt: number;
  /** Set when you picked a different service than the one assumed. */
  dep?: number;
  /** "I'm on the 17:58": you're on it and it's taken to be on time. */
  onboard?: boolean;
}

export function loadTrip(): SavedTrip | null {
  try {
    return JSON.parse(localStorage.getItem(TRIP_KEY) ?? 'null');
  } catch {
    return null;
  }
}

export function saveTrip(trip: SavedTrip | null) {
  if (trip) localStorage.setItem(TRIP_KEY, JSON.stringify(trip));
  else localStorage.removeItem(TRIP_KEY);
}

/** A trip someone shared with you, kept until you dismiss it or it's over. */
export function loadShared(): SharedTrip | null {
  try {
    return JSON.parse(localStorage.getItem(SHARED_KEY) ?? 'null');
  } catch {
    return null;
  }
}

export function saveShared(trip: SharedTrip | null) {
  try {
    if (trip) localStorage.setItem(SHARED_KEY, JSON.stringify(trip));
    else localStorage.removeItem(SHARED_KEY);
  } catch {
    /* private mode: the trip still shows for this visit */
  }
}

/** Trips you've started, newest last (for learning your commute). */
export function loadHistory(): TripRecord[] {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) ?? '[]');
  } catch {
    return [];
  }
}

export function saveHistory(history: TripRecord[]) {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  } catch {
    /* full or private: the app works without it */
  }
}

export async function loadTimetables(): Promise<Timetable[]> {
  return tx<Timetable[]>('timetables', 'readonly', (s) => s.getAll()).catch(
    () => []
  );
}

/** When timetables were last brought up to date (ISO string), if ever. */
export async function loadSyncedAt(): Promise<string | undefined> {
  return tx<string | undefined>('meta', 'readonly', (s) =>
    s.get('syncedAt')
  ).catch(() => undefined);
}

/** Every published timetable (downloaded or not) and the optional packs, saved by the last sync. */
export interface Catalogue {
  entries: IndexEntry[];
  packs: Record<
    string,
    {
      routes: number;
      bytes: number;
      /** sha256 and size of the pack's own list, when it isn't in the index. */
      catalogue?: string;
      catalogueBytes?: number;
    }
  >;
}

export async function loadCatalogue(): Promise<Catalogue> {
  const saved = await tx<Catalogue | undefined>('meta', 'readonly', (s) =>
    s.get('catalogue')
  ).catch(() => undefined);
  return saved ?? { entries: [], packs: {} };
}

/** A pack's own list: the copy kept from last time if it is the same, else downloaded. */
async function ownList(
  pack: string,
  sha: string,
  fetchImpl: typeof fetch
): Promise<IndexEntry[] | null> {
  const key = `list:${pack}`;
  const kept = await tx<{ sha: string; entries: IndexEntry[] } | undefined>(
    'meta',
    'readonly',
    (s) => s.get(key)
  ).catch(() => undefined);
  if (kept?.sha === sha) return kept.entries;
  try {
    const res = await fetchImpl(`${REGION.data}packs/${pack}.json`);
    if (!res.ok) throw new Error(String(res.status));
    const entries = expandList((await res.json()) as OwnList);
    await tx('meta', 'readwrite', (s) => s.put({ sha, entries }, key)).catch(
      () => {}
    );
    return entries;
  } catch {
    return kept?.entries ?? null;
  }
}

export interface SyncResult extends Catalogue {
  timetables: Timetable[];
  downloaded: number;
  removed: number;
  offline: boolean;
}

/**
 * Brings IndexedDB in line with the published data/index.json: everything
 * except optional packs, plus the `packs` asked for (see packs.ts).
 * `fetchImpl` is injectable for tests.
 */
export async function sync(
  want: { packs?: string[]; lines?: string[]; lists?: string[] } = {},
  fetchImpl: typeof fetch = fetch.bind(globalThis)
): Promise<SyncResult> {
  const packs = want.packs ?? [];
  const lines = want.lines ?? [];
  const lists = want.lists ?? [];
  const local = await loadTimetables();
  let index: {
    hash?: string;
    timetables: IndexEntry[];
    packs?: Catalogue['packs'];
  };
  try {
    const res = await fetchImpl(`${REGION.data}index.json`, {
      cache: 'no-cache',
    });
    if (!res.ok) throw new Error(String(res.status));
    index = await res.json();
  } catch {
    const known = await loadCatalogue();
    return {
      ...known,
      timetables: local,
      downloaded: 0,
      removed: 0,
      offline: true,
    };
  }
  // Packs listed apart (own-list.ts): their entries join the index when wanted.
  for (const pack of lists) {
    const sha = index.packs?.[pack]?.catalogue;
    if (!sha) continue;
    const listed = await ownList(pack, sha, fetchImpl);
    if (listed) index.timetables = [...index.timetables, ...listed];
  }
  const catalogue: Catalogue = {
    entries: index.timetables,
    packs: index.packs ?? {},
  };
  await tx('meta', 'readwrite', (s) => s.put(catalogue, 'catalogue')).catch(
    () => {}
  );
  // One comparison covers everything: same data and packs, nothing to fetch.
  const version = `${index.hash}|${[...packs].sort().join(',')}|${[...lines].sort().join(',')}|${[...lists].sort().join(',')}`;
  const knownVersion = await tx<string | undefined>('meta', 'readonly', (s) =>
    s.get('indexHash')
  ).catch(() => undefined);
  if (index.hash && version === knownVersion && local.length) {
    await tx('meta', 'readwrite', (s) =>
      s.put(new Date().toISOString(), 'syncedAt')
    ).catch(() => {});
    return {
      ...catalogue,
      timetables: local,
      downloaded: 0,
      removed: 0,
      offline: false,
    };
  }
  const wantedList = wantedEntries(index.timetables, packs, lines);
  const have = new Map(local.map((t) => [t.entry.id, t]));
  const wanted = new Set(wantedList.map((e) => e.id));
  let downloaded = 0;
  let failed = 0;
  const fresh: Timetable[] = [];
  await Promise.all(
    wantedList.map(async (entry) => {
      const cached = have.get(entry.id);
      if (cached && cached.entry.sha256 === entry.sha256) {
        fresh.push({ entry, tables: cached.tables }); // metadata may have changed
        return;
      }
      try {
        // The compact file (format 2) when the index has one: much smaller.
        const folder = entry.compact ? 'timetables-v2' : 'timetables';
        const res = await fetchImpl(`${REGION.data}${folder}/${entry.id}.json`);
        fresh.push({ entry, tables: routeTables(await res.json()) });
        downloaded++;
      } catch {
        failed++;
        if (cached) fresh.push(cached);
      }
    })
  );
  const removed = local.filter((t) => !wanted.has(t.entry.id)).length;
  await tx('timetables', 'readwrite', (s) => {
    for (const t of local) if (!wanted.has(t.entry.id)) s.delete(t.entry.id);
    for (const t of fresh) s.put(t);
  });
  await tx('meta', 'readwrite', (s) => {
    s.put(new Date().toISOString(), 'syncedAt');
    // Only remembered when complete, so a failed download is retried next time.
    if (!failed && index.hash) s.put(version, 'indexHash');
  }).catch(() => {});
  return {
    ...catalogue,
    timetables: fresh,
    downloaded,
    removed,
    offline: false,
  };
}
