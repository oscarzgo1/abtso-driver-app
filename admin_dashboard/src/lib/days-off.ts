// Which days of a pay period each employee worked, was on holiday, or was off
// (a tramper's two-day pause after five days out, say). Worked out from the
// clock-in and clock-out records and the approved holidays: nobody has to
// enter anything. Days are UK calendar dates, 'YYYY-MM-DD'.
import { londonDay, ukDate, ukTime, type RestText } from './payroll-data';

export interface WorkSpan { start_time: string; end_time: string | null }
export interface Holiday { driver_id: string; start_date: string; end_date: string }

export interface DaysSummary {
  worked: string[];
  off: string[];
  holiday: string[];
}

/** Someone with no shift in the period is still listed if they worked this recently before it. */
export const RECENT_DAYS = 28;

export const addDays = (ymd: string, n: number) => {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
};

function eachDay(from: string, to: string): string[] {
  const out: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d);
  return out;
}

/** Every date a shift touches. A shift still running counts up to now. */
function datesOf(shift: WorkSpan, now: number): string[] {
  const start = new Date(shift.start_time).getTime();
  if (!(start <= now)) return [];
  // A clock-out exactly at midnight does not make the next day a worked one.
  const end = Math.max(start, (shift.end_time ? new Date(shift.end_time).getTime() : now) - 1);
  return eachDay(londonDay(shift.start_time), londonDay(new Date(end).toISOString()));
}

export function workedDates(shifts: WorkSpan[], now = Date.now()): Set<string> {
  return new Set(shifts.flatMap(s => datesOf(s, now)));
}

const onHoliday = (holidays: Holiday[], day: string) => holidays.some(h => h.start_date <= day && day <= h.end_date);

/**
 * One employee's days between `from` and `to`. `shifts` is their whole
 * history, so that a night shift started before the period still counts.
 * Days before their first ever shift, and days that haven't happened yet
 * (today included, until they clock in), are not called days off.
 */
export function summariseDays(shifts: WorkSpan[], holidays: Holiday[], from: string, to: string, now = Date.now()): DaysSummary {
  const worked = workedDates(shifts, now);
  const out: DaysSummary = { worked: [], off: [], holiday: [] };
  if (worked.size === 0) return out;
  const first = [...worked].sort()[0];
  const today = londonDay(new Date(now).toISOString());
  const lastKnown = worked.has(today) ? today : addDays(today, -1);
  for (const day of eachDay(from > first ? from : first, to < lastKnown ? to : lastKnown)) {
    if (worked.has(day)) out.worked.push(day);
    else if (onHoliday(holidays, day)) out.holiday.push(day);
    else out.off.push(day);
  }
  return out;
}

/** The days off (holidays aside) since the shift before this one. */
export function offBefore(shift: WorkSpan, allShifts: WorkSpan[], holidays: Holiday[], now = Date.now()): string[] {
  const start = new Date(shift.start_time).getTime();
  const earlier = workedDates(allShifts.filter(s => new Date(s.start_time).getTime() < start), now);
  if (earlier.size === 0) return [];
  const last = [...earlier].sort().pop()!;
  return eachDay(addDays(last, 1), addDays(londonDay(shift.start_time), -1)).filter(d => !onHoliday(holidays, d));
}

const uk = (ymd: string) => ymd.split('-').reverse().join('/');

/** Unbroken runs of dates: "07/11/2026 - 08/11/2026 (2 days); 14/11/2026 (1 day)". */
export function dateRuns(days: string[]): string {
  const runs: { from: string; to: string; n: number }[] = [];
  for (const day of [...days].sort()) {
    const run = runs[runs.length - 1];
    if (run && addDays(run.to, 1) === day) { run.to = day; run.n += 1; }
    else runs.push({ from: day, to: day, n: 1 });
  }
  return runs.map(r => `${r.n > 1 ? `${uk(r.from)} - ${uk(r.to)}` : uk(r.from)} (${r.n} day${r.n === 1 ? '' : 's'})`).join('; ');
}

export function groupByDriver<T extends { driver_id: string }>(rows: T[]): Map<string, T[]> {
  const out = new Map<string, T[]>();
  for (const r of rows) {
    const list = out.get(r.driver_id);
    if (list) list.push(r); else out.set(r.driver_id, [r]);
  }
  return out;
}

/**
 * Employees who worked shortly before the period but not once inside it: they
 * belong on the sheet, as off, rather than silently missing.
 */
export function restingDrivers<T extends WorkSpan & { driver_id: string }>(allShifts: T[], from: string, to: string): T[] {
  const since = addDays(from, -RECENT_DAYS);
  const out: T[] = [];
  for (const list of groupByDriver(allShifts).values()) {
    const days = list.map(s => londonDay(s.start_time));
    if (days.some(d => d >= from && d <= to)) continue;
    if (days.some(d => d >= since && d < from)) out.push(list[0]);
  }
  return out;
}

const stamp = (iso: string) => `${ukDate(iso)} ${ukTime(iso)}`;

/**
 * The night out rest that followed a shift: when paid time stopped, until when
 * the rest was chosen, and when the next shift actually started.
 */
export function restAfter(
  shift: { start_time: string; rest_started_at?: string | null; rest_until?: string | null },
  allShifts: { start_time: string }[],
  now = Date.now(),
): RestText | undefined {
  const from = shift.rest_started_at;
  if (!from) return undefined;
  const begun = new Date(from).getTime();
  const next = allShifts.map(s => s.start_time)
    .filter(t => new Date(t).getTime() >= begun && t !== shift.start_time)
    .sort((a, b) => new Date(a).getTime() - new Date(b).getTime())[0];
  const hours = Math.round(((next ? new Date(next).getTime() : now) - begun) / 36000) / 100;
  return {
    from: stamp(from),
    plannedUntil: shift.rest_until ? stamp(shift.rest_until) : '',
    ended: next ? stamp(next) : 'Still resting',
    hours,
    early: Boolean(next && shift.rest_until && new Date(next) < new Date(shift.rest_until)),
  };
}

export const restRange = (r: RestText) => `${r.from} - ${r.ended}${r.early ? ' (started early)' : ''}`;

export async function loadApprovedHolidays(
  db: import('@supabase/supabase-js').SupabaseClient, organizationId: string,
): Promise<Holiday[]> {
  const out: Holiday[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from('employee_holidays')
      .select('driver_id, start_date, end_date')
      .eq('organization_id', organizationId).eq('status', 'approved')
      .order('id').range(from, from + 999);
    if (error) throw error;
    out.push(...((data ?? []) as Holiday[]));
    if (!data || data.length < 1000) return out;
  }
}
