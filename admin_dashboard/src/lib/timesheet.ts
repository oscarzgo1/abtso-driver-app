// The weekly timesheet in the layout offices already work from: one row per
// duty. A duty runs on across night outs (the rest is shown, not paid) until
// the driver clocks out normally. Where the new day after a rest falls in the
// next pay week, the duty is cut there into an earlier and a later portion.
import { londonDay } from './payroll-data';
import { addDays, dateRuns, offBefore, type Holiday } from './days-off';

export interface TimesheetShift {
  id: string;
  driver_id: string;
  start_time: string;
  end_time: string | null;
  start_lat?: number | null;
  start_lng?: number | null;
  end_lat?: number | null;
  end_lng?: number | null;
  rest_started_at?: string | null;
  rest_until?: string | null;
}

export interface TimesheetDepot { name: string; latitude: number; longitude: number; geofence_radius_m: number }

export type WeekStart = 'monday' | 'sunday';

/** The driver ends a rest by starting the next day. A clock-in later than this is a new duty. */
const LONGEST_REST_MS = 7 * 24 * 3600_000;

export const TIMESHEET_COLUMNS: { key: string; label: string }[] = [
  { key: 'date', label: 'Date' },
  { key: 'driver', label: 'Driver' },
  { key: 'phone', label: 'Phone' },
  { key: 'inTime', label: 'Clock-in (Time)' },
  { key: 'inStatus', label: 'Clock-in (Status)' },
  { key: 'inPlace', label: 'Clock-in (Place)' },
  { key: 'outTime', label: 'Clock-out (Time)' },
  { key: 'outStatus', label: 'Clock-out (Status)' },
  { key: 'outPlace', label: 'Clock-out (Place)' },
  { key: 'worked', label: 'Worked' },
  { key: 'breakTime', label: 'Break' },
  { key: 'nightOuts', label: 'Night Outs' },
  { key: 'nightTime', label: 'Night Outs (Time)' },
  { key: 'clockedBy', label: 'Clocked by' },
  { key: 'portion', label: 'Payroll portion' },
  { key: 'nightRanges', label: 'Night Outs (From - To)' },
  { key: 'offCount', label: 'Days Off Before' },
  { key: 'offDates', label: 'Days Off (Dates)' },
];

export type TimesheetRow = Record<string, string | number>;

const clock = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const stamp = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

/** "15h 41m", "9h 0m", "54m", "0m". */
export function duration(ms: number): string {
  const total = Math.max(0, Math.round(ms / 60000));
  const h = Math.floor(total / 60);
  return h ? `${h}h ${total % 60}m` : `${total}m`;
}

/** The first date of the pay week a date falls in. */
export function weekOf(ymd: string, startsOn: WeekStart): string {
  const [y, m, d] = ymd.split('-').map(Number);
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return addDays(ymd, -((weekday - (startsOn === 'monday' ? 1 : 0) + 7) % 7));
}

function metres(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const rad = Math.PI / 180;
  const h = Math.sin((bLat - aLat) * rad / 2) ** 2 + Math.cos(aLat * rad) * Math.cos(bLat * rad) * Math.sin((bLng - aLng) * rad / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(h));
}

/** Inside or outside a depot's geofence, and which depot is nearest. */
function placeOf(lat: number | null | undefined, lng: number | null | undefined, depots: TimesheetDepot[]) {
  if (lat == null || lng == null || depots.length === 0) return { status: '', place: '' };
  const near = depots
    .map(d => ({ d, away: metres(Number(lat), Number(lng), Number(d.latitude), Number(d.longitude)) }))
    .sort((a, b) => a.away - b.away);
  const inside = near.find(n => n.away <= Number(n.d.geofence_radius_m));
  return { status: inside ? 'Inside' : 'Outside', place: (inside ?? near[0]).d.name };
}

/** One driver's shifts, joined into duties wherever a night out links them. */
export function dutiesOf<T extends TimesheetShift>(shifts: T[]): T[][] {
  const duties: T[][] = [];
  for (const shift of [...shifts].sort((a, b) => Date.parse(a.start_time) - Date.parse(b.start_time))) {
    const duty = duties[duties.length - 1];
    const rest = duty?.[duty.length - 1].rest_started_at;
    if (rest && Date.parse(shift.start_time) - Date.parse(rest) <= LONGEST_REST_MS) duty.push(shift);
    else duties.push([shift]);
  }
  return duties;
}

export function buildTimesheet<T extends TimesheetShift>(options: {
  /** every shift, so duties and days off are right at the edges of the period */
  shifts: T[];
  /** the shifts the screen's filters show; a row appears if it holds one */
  shown: Set<string>;
  people: Map<string, { name: string; phone: string }>;
  depots: TimesheetDepot[];
  holidays: Map<string, Holiday[]>;
  weekStartsOn: WeekStart;
  now?: number;
}): TimesheetRow[] {
  const { shifts, shown, people, depots, holidays, weekStartsOn, now = Date.now() } = options;
  const byDriver = new Map<string, T[]>();
  for (const s of shifts) byDriver.set(s.driver_id, [...(byDriver.get(s.driver_id) ?? []), s]);

  const rows: (TimesheetRow & { sort: string })[] = [];
  for (const [driverId, mine] of byDriver) {
    for (const duty of dutiesOf(mine)) {
      // Cut the duty where the pay week changes between one day and the next.
      const portions: { from: number; to: number }[] = [{ from: 0, to: 1 }];
      for (let i = 1; i < duty.length; i++) {
        const changed = weekOf(londonDay(duty[i].start_time), weekStartsOn) !== weekOf(londonDay(duty[i - 1].start_time), weekStartsOn);
        if (changed) portions.push({ from: i, to: i + 1 });
        else portions[portions.length - 1].to = i + 1;
      }
      portions.forEach((p, index) => {
        const part = duty.slice(p.from, p.to);
        if (!part.some(s => shown.has(s.id))) return;
        const first = part[0];
        const last = part[part.length - 1];
        const next = duty[p.to];
        let worked = 0, rested = 0;
        const ranges: string[] = [];
        part.forEach((s, i) => {
          worked += (s.end_time ? Date.parse(s.end_time) : now) - Date.parse(s.start_time);
          if (!s.rest_started_at) return;
          const resumed = duty[p.from + i + 1]?.start_time;
          if (resumed) {
            rested += Date.parse(resumed) - Date.parse(s.rest_started_at);
            const early = s.rest_until && Date.parse(resumed) < Date.parse(s.rest_until) ? ' (started early)' : '';
            ranges.push(`${stamp.format(new Date(s.rest_started_at))} - ${stamp.format(new Date(resumed))}${early}`);
          } else {
            const until = s.rest_until ? `, new day from ${stamp.format(new Date(s.rest_until))}` : '';
            ranges.push(`${stamp.format(new Date(s.rest_started_at))} - not started again${until}`);
          }
        });
        const into = index === 0 ? placeOf(first.start_lat, first.start_lng, depots) : { status: '', place: '' };
        // An earlier portion ends where the next week's day begins, not at a clock-out.
        const out = next ? { status: '', place: '' } : placeOf(last.end_lat, last.end_lng, depots);
        const outAt = next ? next.start_time : last.end_time;
        const off = offBefore(first, mine, holidays.get(driverId) ?? [], now);
        const person = people.get(driverId);
        const date = londonDay(first.start_time);
        rows.push({
          sort: first.start_time,
          date,
          driver: person?.name ?? 'Driver',
          phone: person?.phone ?? '',
          inTime: clock.format(new Date(first.start_time)),
          inStatus: into.status,
          inPlace: into.place,
          outTime: outAt ? clock.format(new Date(outAt)) : '',
          outStatus: outAt ? out.status : '',
          outPlace: outAt ? out.place : '',
          worked: duration(worked),
          breakTime: duration(0),
          nightOuts: part.filter(s => s.rest_started_at).length,
          nightTime: duration(rested),
          clockedBy: '',
          portion: portions.length === 1 ? ''
            : index === 0 ? 'Earlier portion of a split shift'
            : index === portions.length - 1 ? 'Later portion of a split shift'
            : 'Middle portion of a split shift',
          nightRanges: ranges.join('; '),
          offCount: off.length,
          offDates: dateRuns(off),
        });
      });
    }
  }
  return rows
    .sort((a, b) => b.sort.localeCompare(a.sort))
    .map(({ sort: _sort, ...row }) => row);
}
