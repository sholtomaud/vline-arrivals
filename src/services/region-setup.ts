/**
 * Starts the app in the right region: the one chosen in Settings, or on
 * first open the one whose time zone the phone is in. Sets the clock and
 * where timetables come from (and are kept).
 */
import { setZone } from './eta-service.ts';
import { REGIONS, regionFor, switchRegion, type Region } from './regions.ts';
import {
  loadSettings,
  saveSettings,
  setDataRegion,
} from './timetable-store.ts';

let current: Region = REGIONS[0];

export function currentRegion(): Region {
  return current;
}

function phoneZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return REGIONS[0].timezone;
  }
}

export function applyRegion(region: Region) {
  const changed = current.id !== region.id;
  current = region;
  setZone(region.timezone);
  setDataRegion(region.id, region.data);
  if (changed && typeof dispatchEvent === 'function')
    dispatchEvent(new Event('regionchange'));
}

/** On start: the chosen region, or the guess (remembered, with that region's own first trip). */
export function startRegion(): Region {
  const settings = loadSettings();
  const region = regionFor(REGIONS, settings.region, phoneZone());
  if (!settings.region && region.id !== REGIONS[0].id)
    saveSettings(switchRegion(settings, REGIONS[0].id, region.id, REGIONS));
  applyRegion(region);
  return region;
}

/** Settings: move to another region, keeping this one's trip for later. */
export function moveToRegion(id: string): Region {
  const settings = loadSettings();
  const from = current.id;
  const region = REGIONS.find((r) => r.id === id) ?? REGIONS[0];
  if (region.id !== from)
    saveSettings(switchRegion(settings, from, region.id, REGIONS));
  applyRegion(region);
  return region;
}
