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
import type { IndexEntry, Timetable, Table } from './eta-service.ts';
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
}

export const DEFAULT_SETTINGS: Settings = {
  from: 'Southern Cross',
  home: 'Wendouree',
};

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore('timetables', { keyPath: 'entry.id' });
      req.result.createObjectStore('meta');
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function tx<T>(
  store: string,
  mode: IDBTransactionMode,
  fn: (s: IDBObjectStore) => IDBRequest<T> | void
): Promise<T> {
  return open().then(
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
  await tx('meta', 'readwrite', (s) => s.put(settings, 'settings')).catch(
    () => {}
  );
}

/** Restores defaults from IndexedDB if localStorage was cleared. */
export async function recoverSettings(): Promise<Settings | null> {
  if (localStorage.getItem(SETTINGS_KEY)) return null;
  const saved = await tx<Settings | undefined>('meta', 'readonly', (s) =>
    s.get('settings')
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

export interface SyncResult {
  timetables: Timetable[];
  downloaded: number;
  removed: number;
  offline: boolean;
}

/**
 * Brings IndexedDB in line with the published data/index.json.
 * `fetchImpl` is injectable for tests.
 */
export async function sync(
  fetchImpl: typeof fetch = fetch.bind(globalThis)
): Promise<SyncResult> {
  const local = await loadTimetables();
  let index: { hash?: string; timetables: IndexEntry[] };
  try {
    const res = await fetchImpl('data/index.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error(String(res.status));
    index = await res.json();
  } catch {
    return { timetables: local, downloaded: 0, removed: 0, offline: true };
  }
  // One comparison covers everything: same overall hash, nothing to fetch.
  const knownHash = await tx<string | undefined>('meta', 'readonly', (s) =>
    s.get('indexHash')
  ).catch(() => undefined);
  if (index.hash && index.hash === knownHash && local.length) {
    await tx('meta', 'readwrite', (s) =>
      s.put(new Date().toISOString(), 'syncedAt')
    ).catch(() => {});
    return { timetables: local, downloaded: 0, removed: 0, offline: false };
  }
  // With GTFS data, PDFs that won't be used aren't downloaded (regular ones,
  // and temporary ones GTFS already covers); the index says which.
  const hasGtfs = index.timetables.some((e) => e.source === 'gtfs');
  index.timetables = index.timetables.filter(
    (e) => !hasGtfs || !(e.fallback || e.superseded)
  );
  const have = new Map(local.map((t) => [t.entry.id, t]));
  const wanted = new Set(index.timetables.map((e) => e.id));
  let downloaded = 0;
  const fresh: Timetable[] = [];
  await Promise.all(
    index.timetables.map(async (entry) => {
      const cached = have.get(entry.id);
      if (cached && cached.entry.sha256 === entry.sha256) {
        fresh.push({ entry, tables: cached.tables }); // metadata may have changed
        return;
      }
      try {
        const res = await fetchImpl(`data/timetables/${entry.id}.json`);
        const body: { tables: Table[] } = await res.json();
        fresh.push({ entry, tables: body.tables });
        downloaded++;
      } catch {
        if (cached) fresh.push(cached);
      }
    })
  );
  const removed = local.filter((t) => !wanted.has(t.entry.id)).length;
  await tx('timetables', 'readwrite', (s) => {
    for (const t of local) if (!wanted.has(t.entry.id)) s.delete(t.entry.id);
    for (const t of fresh) s.put(t);
  });
  await tx('meta', 'readwrite', (s) =>
    s.put(new Date().toISOString(), 'syncedAt')
  ).catch(() => {});
  return { timetables: fresh, downloaded, removed, offline: false };
}
