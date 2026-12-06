/**
 * The trip drawn as a line, left to right: its stations evenly spaced, the
 * parts by train and by coach, and where the train is now (from GPS, or the
 * timetable plus the delay). No DOM here, so it is unit-tested.
 */
import {
  changesOf,
  formatTime,
  modeName,
  norm,
  type Change,
  type Journey,
} from './eta-service.ts';

export interface TrackStop {
  name: string;
  /** Timetabled time there (for a change: when you get there). */
  t: number;
  /** 0 (where you get on) to 1 (where you get off). */
  x: number;
  kind: 'end' | 'change' | 'stop';
  passed: boolean;
  /** At a change: where you get off to walk, or where you get on. */
  role?: 'walk' | 'board';
  change?: Change;
}

export interface TrackSegment {
  x0: number;
  x1: number;
  mode: string;
}

export interface TrackModel {
  stops: TrackStop[];
  segments: TrackSegment[];
  /** Where the train is, 0 to 1; only when you're on it. */
  at?: number;
  next?: TrackStop;
  /** One line: "Direct, 3 stops on the way" or "Next stop Ballarat, about 18:56". */
  summary: string;
}

/**
 * `now` and `delay` (minutes, on the trip's day) put the train on the line;
 * without them it's just the route.
 */
export function trackModel(
  j: Journey,
  now?: number,
  delay = 0
): TrackModel | null {
  const path = j.path;
  if (!path || path.length < 2) return null;
  const changes = changesOf(j);
  const last = path.length - 1;
  // Each stop's place, and when the train leaves it (later than arriving at a change).
  // A change is one stop, or two when you walk between them: where you get
  // off ("walk") and where you get on ("board").
  let c = 0;
  const leaves: number[] = [];
  const roles: ('walk' | 'board' | null)[] = [];
  const stops: TrackStop[] = path.map((p, i) => {
    const ch = i > 0 && i < last && c < changes.length ? changes[c] : null;
    let role: 'walk' | 'board' | null = null;
    if (ch && norm(p.name) === norm(ch.station)) {
      role = 'board';
      c++;
    } else if (
      ch?.walkFrom &&
      norm(p.name) === norm(ch.walkFrom) &&
      norm(path[i + 1]?.name ?? '') === norm(ch.station)
    )
      role = 'walk';
    roles.push(role);
    leaves.push(role === 'board' ? ch!.dep : p.t);
    return {
      name: p.name,
      t: p.t,
      x: i / last,
      kind: i === 0 || i === last ? 'end' : role ? 'change' : 'stop',
      passed: false,
      ...(role && ch ? { role, change: ch } : {}),
    };
  });

  const segments: TrackSegment[] = [];
  let x0 = 0;
  let mode = j.mode;
  let k = 0;
  stops.forEach((s, i) => {
    if (!roles[i]) return;
    segments.push({ x0, x1: s.x, mode });
    x0 = s.x;
    mode = roles[i] === 'walk' ? 'WALK' : changes[k++].mode;
  });
  segments.push({ x0, x1: 1, mode });

  const middle = stops.filter((s) => s.kind === 'stop').length;
  const onTheWay = middle
    ? `${middle} stop${middle === 1 ? '' : 's'} on the way`
    : 'no stops on the way';
  const where = changes.length
    ? `Change at ${list(changes.map((x) => x.station))}`
    : 'Direct';
  const model: TrackModel = {
    stops,
    segments,
    summary: `${where}, ${onTheWay}`,
  };
  if (now === undefined) return model;

  // Where the timetable has the train, `delay` minutes ago.
  const at = now - delay;
  for (const s of stops) s.passed = s.t <= at;
  if (at < path[0].t) {
    model.at = 0;
    model.summary = `Leaves ${path[0].name} at ${formatTime(path[0].t + delay)}`;
    return model;
  }
  if (at >= path[last].t) {
    model.at = 1;
    model.summary = `At ${path[last].name}`;
    return model;
  }
  let i = 0;
  while (i < last && path[i + 1].t <= at) i++;
  // Waiting for the next part of the trip (or walking to it).
  const changeAt = (name: string) =>
    changes.find(
      (x) =>
        norm(x.station) === norm(name) || norm(x.walkFrom ?? '') === norm(name)
    );
  if (at < leaves[i] || roles[i] === 'walk') {
    const ch = roles[i] ? changeAt(stops[i].name) : undefined;
    if (roles[i] === 'walk' && ch) {
      // On foot, then at the stop until it leaves.
      const span = Math.max(1, ch.walk ?? 0);
      const part = Math.min(1, (at - path[i].t) / span);
      model.at = stops[i].x + (stops[i + 1].x - stops[i].x) * part;
    } else model.at = stops[i].x;
    model.summary = ch
      ? `Change at ${ch.station} for the ${formatTime(ch.dep)} ${modeName(ch.mode)}`
      : `At ${stops[i].name}`;
    model.next = stops[i + 1];
    return model;
  }
  const span = path[i + 1].t - leaves[i];
  const part = span > 0 ? (at - leaves[i]) / span : 1;
  model.at = stops[i].x + (stops[i + 1].x - stops[i].x) * part;
  model.next = stops[i + 1];
  model.summary =
    i + 1 === last
      ? `${stops[i + 1].name} is next: your stop`
      : `Next stop ${stops[i + 1].name}, about ${formatTime(stops[i + 1].t + delay)}`;
  return model;
}

function list(names: string[]): string {
  return names.length < 2
    ? names.join('')
    : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}
