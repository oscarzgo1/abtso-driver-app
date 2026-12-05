import L from 'leaflet';
import { LABEL_META, formatDuration, type Segment } from './journey';

// Draws a journey on a Leaflet layer: one solid, unbroken line through every
// recorded position in time order (so a detour shows as driven; grey where the
// phone sent nothing), a small dot on each position, and a "P" or "?" icon
// wherever the driver stood still (or went silent in one place) for the
// company's alert time or longer. Details show when the pointer is over an icon.

// One canvas renderer per map: hundreds of shapes drawn as SVG nodes made the
// map slow, and changing them during a zoom could crash it.
const canvases = new WeakMap<L.Map, L.Canvas>();
const canvasFor = (map?: L.Map): L.Renderer | undefined => {
  if (!map) return undefined;
  let r = canvases.get(map);
  if (!r) { r = L.canvas({ padding: 0.5 }); canvases.set(map, r); }
  return r;
};

const hm = (ms: number) => new Date(ms).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

type LatLng = { lat: number; lng: number };

const SAME_PLACE_M = 500; // silence that starts and ends this close happened in one place

const day = (ms: number) => new Date(ms).toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short' });
const escapeText = (v: string) => v.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** The middle position of a stop: steadier than whichever ping came first. */
function centreOf(path: LatLng[]): LatLng {
  const mid = (values: number[]) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
  return { lat: mid(path.map(p => p.lat)), lng: mid(path.map(p => p.lng)) };
}

function legMetres(a: LatLng, b: LatLng): number {
  const x = (b.lng - a.lng) * Math.cos((a.lat * Math.PI) / 180);
  return 111320 * Math.hypot(b.lat - a.lat, x);
}

type StopKind = 'long' | 'short' | 'lost';

function stopIcon(kind: StopKind, dim: boolean): L.DivIcon {
  const size = kind === 'short' ? 22 : 30;
  return L.divIcon({
    className: '',
    html: `<div class="jm-stop jm-stop--${kind}" style="opacity:${dim ? 0.4 : 1}"><span class="jm-stop-dot">${kind === 'lost' ? '?' : 'P'}</span></div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

/** Everything a manager needs about one stop. */
function stopCard(seg: Segment, kind: StopKind, alertMinutes: number | undefined, place: string): string {
  const title = kind === 'long' ? 'Long stop' : kind === 'lost' ? 'No signal, same place' : LABEL_META[seg.label].text;
  const lines = [
    `<strong>${title}: ${formatDuration(seg.durationMs)}</strong>`,
    `${day(seg.start)}, ${hm(seg.start)} to ${day(seg.start) === day(seg.end) ? '' : `${day(seg.end)}, `}${hm(seg.end)}`,
  ];
  if (kind !== 'short' && alertMinutes) lines.push(`Alert time (${alertMinutes} min) reached at ${hm(seg.start + alertMinutes * 60000)}`);
  lines.push(escapeText(place));
  return lines.join('<br>');
}

export function drawJourney(
  layer: L.LayerGroup,
  segments: Segment[],
  opts: {
    selected?: number | null;
    onSelect?: (i: number) => void;
    map?: L.Map;
    /** The company's alert time, in minutes. */
    alertMinutes?: number;
    /** Names a position (a depot, say); coordinates otherwise. */
    placeOf?: (pt: LatLng) => string;
  } = {},
): L.LatLngExpression[] {
  const bounds: L.LatLngExpression[] = [];
  const { selected = null, onSelect, alertMinutes } = opts;
  const placeOf = opts.placeOf ?? ((pt: LatLng) => `${pt.lat.toFixed(5)}, ${pt.lng.toFixed(5)}`);
  const renderer = canvasFor(opts.map);
  const isDim = (i: number) => selected !== null && selected !== i;
  // The line goes through every position. Only inside a long stop is it drawn
  // through the middle, without hours of GPS wobble.
  const linePath = (seg: Segment): LatLng[] =>
    seg.label === 'stopped' ? [seg.from, centreOf(seg.path), seg.to] : seg.path;
  const points = (seg: Segment) => linePath(seg).map(p => [p.lat, p.lng] as [number, number]);

  segments.forEach(seg => seg.path.forEach(p => bounds.push([p.lat, p.lng])));

  // 1. White edge under the whole route, so it stands out from the map's own roads.
  segments.forEach((seg, i) => {
    L.polyline(points(seg), { renderer, color: '#fff', weight: 11, opacity: isDim(i) ? 0.3 : 1, lineCap: 'round', lineJoin: 'round', interactive: false }).addTo(layer);
  });

  // 2. The route itself, solid from start to end.
  segments.forEach((seg, i) => {
    L.polyline(points(seg), {
      renderer,
      color: seg.label === 'no_signal' ? '#6B7280' : LABEL_META.moving.color,
      weight: 6,
      opacity: isDim(i) ? 0.25 : 1,
      lineCap: 'round',
      lineJoin: 'round',
      interactive: false,
    }).addTo(layer);
    // A wide, invisible line on top so the route can be clicked to select that stretch.
    const hit = L.polyline(points(seg), { renderer, weight: 18, opacity: 0, lineCap: 'round' }).addTo(layer);
    hit.on('click', () => onSelect?.(i));
    hit.bindTooltip(`${LABEL_META[seg.label].text} ${hm(seg.start)} to ${hm(seg.end)} (${formatDuration(seg.durationMs)})`, { sticky: true });
  });

  // 3. Every recorded position, with its time and the distance driven by then.
  let metres = 0;
  let lastT = -Infinity;
  segments.forEach((seg, i) => {
    seg.path.forEach((p, k) => {
      if (seg.label === 'moving' && k > 0) metres += legMetres(seg.path[k - 1], p);
      if (p.synthetic || p.t <= lastT) return;
      // Inside a long stop the marker speaks for the pings, unless it is selected.
      if (seg.label === 'stopped' && selected !== i) return;
      lastT = p.t;
      // A dark dot inside the line: visible, without breaking the line up.
      L.circleMarker([p.lat, p.lng], { renderer, radius: 2.2, weight: 0, fillColor: '#0B1F66', fillOpacity: isDim(i) ? 0.3 : 1 })
        .addTo(layer)
        .on('click', () => onSelect?.(i))
        .bindTooltip(`${day(p.t)}, ${hm(p.t)} · ${(metres / 1000).toFixed(1)} km`, { direction: 'top', offset: [0, -4] });
    });
  });

  // 4. Stops that reached the alert time, and silences that long in one place.
  // A shorter stop gets its marker while it is selected in the timeline.
  segments.forEach((seg, i) => {
    const kind: StopKind | null =
      seg.label === 'stopped' ? 'long'
        : seg.label === 'no_signal' && alertMinutes && seg.durationMs >= alertMinutes * 60000 && legMetres(seg.from, seg.to) <= SAME_PLACE_M ? 'lost'
          : seg.label === 'stationary' && selected === i ? 'short'
            : null;
    if (!kind) return;
    const c = centreOf(seg.path);
    L.marker([c.lat, c.lng], { icon: stopIcon(kind, isDim(i)), zIndexOffset: selected === i ? 450 : kind === 'long' ? 300 : 200 })
      .addTo(layer)
      .on('click', () => onSelect?.(i))
      .bindTooltip(stopCard(seg, kind, alertMinutes, placeOf(c)), { direction: 'top', offset: [0, -18], className: 'jm-card' });
  });

  // Where the journey starts.
  const first = segments[0]?.path[0];
  if (first) {
    L.circleMarker([first.lat, first.lng], { renderer, radius: 7, color: '#fff', weight: 3, fillColor: '#111', fillOpacity: 1 })
      .addTo(layer)
      .bindTooltip(`Start ${hm(segments[0].start)}`);
  }

  return bounds;
}
