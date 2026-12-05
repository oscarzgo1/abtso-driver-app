// Journey history: turns a shift's raw GPS pings into labelled stretches —
// Moving, Short stop, Long stop (reached the alert time) and
// No signal (the phone sent nothing) — so a manager can show exactly where
// a driver was and for how long, from clock-in onwards.

export type JourneyLabel = 'moving' | 'stationary' | 'stopped' | 'no_signal';

export interface Ping {
  lat: number;
  lng: number;
  /** metres per second as reported by the phone, if any */
  speed: number | null;
  /** radius of uncertainty in metres, if the phone reported one */
  accuracy?: number | null;
  /** epoch ms */
  t: number;
}

/** A position on a segment; `synthetic` marks the closing point added at clock-out or "now". */
export interface PathPoint { lat: number; lng: number; t: number; synthetic?: boolean }

export interface Segment {
  label: JourneyLabel;
  start: number;
  end: number;
  durationMs: number;
  distanceM: number;
  /** first and last coordinate of the stretch (for no_signal: either side of the gap) */
  from: { lat: number; lng: number };
  to: { lat: number; lng: number };
  /** every ping inside the stretch, for drawing */
  path: PathPoint[];
}

export interface JourneyOptions {
  /** a still stretch at least this long is "Stopped", shorter is "Stationary" */
  stoppedMinutes: number;
  /** no ping for longer than this is a "No signal" gap */
  maxGapMinutes: number;
}

export const DEFAULT_JOURNEY_OPTIONS: JourneyOptions = { stoppedMinutes: 15, maxGapMinutes: 20 };

const MOVING_SPEED_MS = 1.0; // about 2 mph
const MOVING_DISTANCE_M = 120; // more than GPS drift between two pings
const MIN_MOVE_M = 40; // a speed reading only counts as moving when the position really changed this much
const MAX_ACCURACY_M = 100; // a vaguer fix (cell-tower guess) can be kilometres off
const DUPLICATE_MS = 20000; // two uploads of the same moment
const IMPOSSIBLE_SPEED_MS = 45; // about 100 mph: no lorry does this

export function haversineM(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

/**
 * Removes the fixes that drew false routes: vague positions, doubled uploads
 * and single points thrown far off the road. A vague fix that could still be
 * the last good place is kept there, so a long stop indoors isn't turned
 * into a "no signal" gap.
 */
export function cleanPings(pings: Ping[]): Ping[] {
  const out: Ping[] = [];
  for (const raw of [...pings].sort((a, b) => a.t - b.t)) {
    const prev = out[out.length - 1];
    let p = raw;
    if ((p.accuracy ?? 0) > MAX_ACCURACY_M) {
      if (!prev || haversineM(prev, p) > p.accuracy!) continue;
      p = { ...prev, t: p.t, speed: 0 };
    }
    if (prev && p.t - prev.t < DUPLICATE_MS) {
      if (p.accuracy != null && (prev.accuracy == null || p.accuracy < prev.accuracy)) out[out.length - 1] = { ...p, t: prev.t };
      continue;
    }
    out.push(p);
  }
  const tooFast = (a: Ping, b: Ping) => haversineM(a, b) / Math.max((b.t - a.t) / 1000, 1) > IMPOSSIBLE_SPEED_MS;
  // A spike jumps away and straight back; a single bad leg is left alone.
  return out.filter((p, i) => i === 0 || i === out.length - 1 || !(tooFast(out[i - 1], p) && tooFast(p, out[i + 1])));
}

/**
 * @param pings   GPS pings in time order
 * @param endAt   where the journey ends (clock-out time, or "now" for a live shift)
 */
export function buildJourney(pings: Ping[], endAt: number, opts: JourneyOptions = DEFAULT_JOURNEY_OPTIONS): Segment[] {
  const sorted = cleanPings(pings);
  if (sorted.length === 0) return [];
  const maxGapMs = opts.maxGapMinutes * 60000;

  type End = Ping & { synthetic?: boolean };
  type Interval = { label: 'moving' | 'still' | 'no_signal'; a: Ping; b: End; dist: number };
  const intervals: Interval[] = [];
  for (let i = 1; i < sorted.length; i++) {
    const a = sorted[i - 1];
    const b = sorted[i];
    const dist = haversineM(a, b);
    if (b.t - a.t > maxGapMs) {
      intervals.push({ label: 'no_signal', a, b, dist });
      continue;
    }
    // A speed reading with almost no distance behind it is GPS jitter, not driving.
    const moving = dist >= MOVING_DISTANCE_M || ((b.speed ?? 0) >= MOVING_SPEED_MS && dist >= MIN_MOVE_M);
    intervals.push({ label: moving ? 'moving' : 'still', a, b, dist });
  }
  // The tail between the last ping and the end of the shift.
  const last = sorted[sorted.length - 1];
  if (endAt - last.t > maxGapMs) {
    intervals.push({ label: 'no_signal', a: last, b: { ...last, t: endAt, synthetic: true }, dist: 0 });
  } else if (endAt > last.t) {
    intervals.push({ label: 'still', a: last, b: { ...last, t: endAt, synthetic: true }, dist: 0 });
  }
  if (intervals.length === 0) {
    return [{
      label: 'stationary', start: sorted[0].t, end: sorted[0].t, durationMs: 0, distanceM: 0,
      from: sorted[0], to: sorted[0], path: [{ lat: sorted[0].lat, lng: sorted[0].lng, t: sorted[0].t }],
    }];
  }

  // Merge neighbouring intervals of the same kind.
  type Run = { label: Interval['label']; a: Ping; b: Ping; dist: number; path: PathPoint[] };
  const point = (p: End): PathPoint => ({ lat: p.lat, lng: p.lng, t: p.t, synthetic: p.synthetic });
  const runs: Run[] = [];
  for (const iv of intervals) {
    const prev = runs[runs.length - 1];
    if (prev && prev.label === iv.label) {
      prev.b = iv.b;
      prev.dist += iv.dist;
      prev.path.push(point(iv.b));
    } else {
      runs.push({ label: iv.label, a: iv.a, b: iv.b, dist: iv.dist, path: [point(iv.a), point(iv.b)] });
    }
  }

  // Short stretches decide Stationary vs Stopped; then merge again so two
  // neighbouring stops of the same kind read as one.
  const stoppedMs = opts.stoppedMinutes * 60000;
  const labelled: Segment[] = [];
  for (const r of runs) {
    const durationMs = r.b.t - r.a.t;
    const label: JourneyLabel = r.label === 'still' ? (durationMs >= stoppedMs ? 'stopped' : 'stationary') : r.label;
    const prev = labelled[labelled.length - 1];
    if (prev && prev.label === label) {
      prev.end = r.b.t;
      prev.durationMs = prev.end - prev.start;
      prev.distanceM += r.dist;
      prev.to = { lat: r.b.lat, lng: r.b.lng };
      prev.path.push(...r.path);
    } else {
      labelled.push({
        label, start: r.a.t, end: r.b.t, durationMs, distanceM: r.dist,
        from: { lat: r.a.lat, lng: r.a.lng }, to: { lat: r.b.lat, lng: r.b.lng }, path: r.path,
      });
    }
  }
  // A short pause squeezed between two stops is still one parked period.
  // (Stationary then Stopped back to back are merged into Stopped.)
  const out: Segment[] = [];
  for (const seg of labelled) {
    const prev = out[out.length - 1];
    const stillKinds = (l: JourneyLabel) => l === 'stationary' || l === 'stopped';
    if (prev && stillKinds(prev.label) && stillKinds(seg.label)) {
      prev.end = seg.end;
      prev.durationMs = prev.end - prev.start;
      prev.label = prev.durationMs >= stoppedMs ? 'stopped' : 'stationary';
      prev.to = seg.to;
      prev.path.push(...seg.path);
    } else {
      out.push({ ...seg });
    }
  }
  return simplify(out, stoppedMs);
}

// ── Tidy-up ───────────────────────────────────────────────────────────────
// Raw pings give a lot of tiny fragments: a pause of under a minute, a "move"
// of 0.0 km between two parks at the same yard. Those are noise, so they are
// folded into their neighbours: what is left is a short list that reads as a
// journey (drove, parked, drove, parked), not a log of every ping.
const BLIP_MAX_MS = 4 * 60000; // a "move" this short ...
const BLIP_MAX_M = 300; // ... covering this little ground ...
const SAME_PLACE_M = 250; // ... between two stops this close is not a journey
const TINY_STOP_MS = 2 * 60000; // a pause shorter than this next to driving is just driving

function joinSegments(a: Segment, b: Segment, label: JourneyLabel): Segment {
  return {
    label, start: a.start, end: b.end, durationMs: b.end - a.start, distanceM: a.distanceM + b.distanceM,
    from: a.from, to: b.to, path: [...a.path, ...b.path],
  };
}

function simplify(input: Segment[], stoppedMs: number): Segment[] {
  const still = (l: JourneyLabel) => l === 'stationary' || l === 'stopped';
  const stillLabel = (s: Segment): JourneyLabel => (s.durationMs >= stoppedMs ? 'stopped' : 'stationary');
  const segs = input.map(s => ({ ...s }));
  for (let guard = 0; guard < 200; guard++) {
    let changed = false;
    // 1. a short move that goes nowhere, between two stops at the same place: one stop
    for (let i = 1; i < segs.length - 1 && !changed; i++) {
      const p = segs[i - 1]; const m = segs[i]; const n = segs[i + 1];
      if (m.label === 'moving' && still(p.label) && still(n.label) && m.durationMs <= BLIP_MAX_MS && m.distanceM <= BLIP_MAX_M && haversineM(p.to, n.from) <= SAME_PLACE_M) {
        const merged = joinSegments(joinSegments(p, m, 'stationary'), n, 'stationary');
        merged.label = stillLabel(merged);
        segs.splice(i - 1, 3, merged);
        changed = true;
      }
    }
    if (changed) continue;
    // 2. two stops (or two drives) side by side are one
    for (let i = 0; i < segs.length - 1 && !changed; i++) {
      const a = segs[i]; const b = segs[i + 1];
      if (still(a.label) && still(b.label)) {
        const merged = joinSegments(a, b, 'stationary');
        merged.label = stillLabel(merged);
        segs.splice(i, 2, merged);
        changed = true;
      } else if (a.label === 'moving' && b.label === 'moving') {
        segs.splice(i, 2, joinSegments(a, b, 'moving'));
        changed = true;
      }
    }
    if (changed) continue;
    // 3. a tiny pause next to driving is part of the drive
    for (let i = 0; i < segs.length && !changed; i++) {
      const s = segs[i];
      if (s.label === 'stationary' && s.durationMs < TINY_STOP_MS) {
        const p = segs[i - 1]; const n = segs[i + 1];
        if (p?.label === 'moving') { segs.splice(i - 1, 2, joinSegments(p, s, 'moving')); changed = true; }
        else if (n?.label === 'moving') { segs.splice(i, 2, joinSegments(s, n, 'moving')); changed = true; }
      }
    }
    if (!changed) break;
  }
  return segs;
}

export interface JourneySummary {
  movingMs: number;
  stationaryMs: number;
  stoppedMs: number;
  noSignalMs: number;
  distanceM: number;
  stops: number;
  longestStopMs: number;
}

export function summarise(segments: Segment[]): JourneySummary {
  const s: JourneySummary = { movingMs: 0, stationaryMs: 0, stoppedMs: 0, noSignalMs: 0, distanceM: 0, stops: 0, longestStopMs: 0 };
  for (const g of segments) {
    if (g.label === 'moving') { s.movingMs += g.durationMs; s.distanceM += g.distanceM; }
    else if (g.label === 'stationary') s.stationaryMs += g.durationMs;
    else if (g.label === 'stopped') { s.stoppedMs += g.durationMs; s.stops += 1; s.longestStopMs = Math.max(s.longestStopMs, g.durationMs); }
    else s.noSignalMs += g.durationMs;
  }
  return s;
}

export function formatDuration(ms: number): string {
  const mins = Math.round(ms / 60000);
  if (mins < 1) return '<1m';
  if (mins < 60) return `${mins}m`;
  return `${Math.floor(mins / 60)}h ${String(mins % 60).padStart(2, '0')}m`;
}

export const LABEL_META: Record<JourneyLabel, { text: string; color: string }> = {
  moving: { text: 'Moving', color: '#1D4ED8' },
  stationary: { text: 'Short stop', color: '#EA580C' },
  stopped: { text: 'Long stop', color: '#DC2626' },
  no_signal: { text: 'No signal', color: '#D99100' },
};
