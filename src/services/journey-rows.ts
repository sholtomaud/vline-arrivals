/**
 * The trip as rows down the page, for the vertical journey line: where you
 * get on, each ride (or walk) with its stops folded, each change, and where
 * you get off. Built on trackModel (track.ts), which places the vehicle; no
 * DOM here, so it is unit-tested.
 */
import {
  changesOf,
  formatTime,
  modeName,
  type Journey,
} from './eta-service.ts';

import { HERE } from './from-here.ts';

/** The first service's mode in words. */
const look0 = (j: Journey) => modeName(j.mode);

/** Packs drawn as a mode of their own, though their services are named as trains. */
const PACK_LOOK: Record<string, string> = { metro: 'METRO' };
import { trackModel, type TrackModel } from './track.ts';

export interface StopRow {
  type: 'stop';
  name: string;
  /** Timetabled time there. */
  time: string;
  kind: 'end' | 'change' | 'stop';
  passed: boolean;
  /** Short, shown: "Change to the 19:00 coach", "Platform 8". */
  note?: string;
  /** The same in full, for screen readers: "change at Ballarat for the 19:00 coach". */
  spoken?: string;
}

export interface LegRow {
  type: 'leg';
  mode: string;
  /** How it is drawn (mode-style.ts): the mode, or its pack's ("METRO" for a Metro train). */
  look: string;
  /** "Train, 3 stops", "Walk 4 min". */
  label: string;
  /** The stops on the way, folded. */
  stops: StopRow[];
}

export interface JourneyRows {
  model: TrackModel;
  rows: (StopRow | LegRow)[];
  /** Where the vehicle is: on which row (a leg, or a stop it waits at) and how far along it. */
  vehicle?: { leg: number; mode: string; part: number };
}

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function journeyRows(
  j: Journey,
  now?: number,
  delay = 0
): JourneyRows | null {
  const model = trackModel(j, now, delay);
  if (!model) return null;
  const { stops, segments } = model;
  const rows: (StopRow | LegRow)[] = [];
  const stopRow = (i: number): StopRow => {
    const s = stops[i];
    const row: StopRow = {
      type: 'stop',
      name: s.name,
      time: formatTime(s.t),
      kind: s.kind,
      passed: s.passed,
    };
    const c = s.change;
    if (i === 0 && j.platform) row.note = `Platform ${j.platform}`;
    else if (c && s.role === 'walk') row.note = 'Get off and walk';
    else if (c && c.walkFrom) {
      row.note = `Board the ${formatTime(c.dep)} ${modeName(c.mode)}`;
      row.spoken = `walk ${c.walk} min from ${c.walkFrom} to ${c.station} for the ${formatTime(c.dep)} ${modeName(c.mode)}`;
    } else if (c) {
      row.note = `Change to the ${formatTime(c.dep)} ${modeName(c.mode)}`;
      row.spoken = `change at ${c.station} for the ${formatTime(c.dep)} ${modeName(c.mode)}`;
    }
    return row;
  };
  // Each leg's look, in the order trackModel makes segments: the first
  // service, then for each change a walk (if any) and the next service.
  const looks = [
    PACK_LOOK[j.pack ?? ''] ?? j.mode,
    ...changesOf(j).flatMap((c) => [
      ...(c.walkFrom ? ['WALK'] : []),
      PACK_LOOK[c.pack ?? ''] ?? c.mode,
    ]),
  ];
  let vehicle: JourneyRows['vehicle'];
  let i = 0;
  rows.push(stopRow(0));
  for (const [k, seg] of segments.entries()) {
    const look = looks[k] ?? seg.mode;
    const folded: StopRow[] = [];
    i++;
    while (i < stops.length && stops[i].x < seg.x1) folded.push(stopRow(i++));
    const ride =
      seg.mode === 'WALK'
        ? `Walk ${stops[i]?.change?.walk ?? ''} min`.replace('  ', ' ')
        : `${look === 'METRO' ? 'Metro' : capital(modeName(seg.mode))}, ${
            folded.length
              ? `${folded.length} stop${folded.length === 1 ? '' : 's'}`
              : 'no stops'
          }`;
    rows.push({
      type: 'leg',
      mode: seg.mode,
      look,
      label: ride,
      stops: folded,
    });
    if (
      model.at !== undefined &&
      model.at >= seg.x0 &&
      model.at <= seg.x1 &&
      !vehicle
    ) {
      const span = seg.x1 - seg.x0;
      vehicle = {
        leg: rows.length - 1,
        mode: look,
        part:
          span > 0 ? Math.round(((model.at - seg.x0) / span) * 1000) / 1000 : 0,
      };
    }
    rows.push(stopRow(i));
  }
  // Planned from your location: you, the walk, then the first stop as where you get on.
  const w = j.walkStart;
  if (w) {
    const first = rows[0] as StopRow;
    const service = `${formatTime(j.dep)} ${look0(j)}`;
    rows.splice(
      0,
      1,
      {
        type: 'stop',
        name: HERE,
        time: formatTime(j.dep - w.minutes),
        kind: 'end',
        passed: first.passed,
      },
      {
        type: 'leg',
        mode: 'WALK',
        look: 'WALK',
        label: `Walk ${w.minutes} min, ${w.metres} m`,
        stops: [],
      },
      {
        ...first,
        kind: 'change',
        note: `Board the ${service}${j.platform ? `, platform ${j.platform}` : ''}`,
        spoken: `walk ${w.minutes} min from your location to ${first.name} for the ${service}`,
      }
    );
    if (vehicle) vehicle = { ...vehicle, leg: vehicle.leg + 2 };
  }
  return { model, rows, ...(vehicle ? { vehicle } : {}) };
}
