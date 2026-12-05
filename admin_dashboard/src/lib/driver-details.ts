// The driver database follows the company's "Driver registration form":
// same columns, same order. One list drives the import, the edit form, the
// table and the export, so a column is added in one place only.
//
// Stored in public.driver_details (migration 109), readable by payroll admins
// of the driver's own company only.
import type { SupabaseClient } from '@supabase/supabase-js';

export type DetailKey =
  | 'registered_at' | 'address_line' | 'post_code' | 'national_insurance_number'
  | 'driving_licence_number' | 'passport_number' | 'share_code' | 'ce_licence_date'
  | 'licence_valid_from' | 'licence_expiry_date' | 'cpc_valid_from' | 'cpc_expiry_date'
  | 'driver_card_expiry_date' | 'licence_points' | 'employment_type' | 'company_or_utr'
  | 'vat_registered' | 'bank_account_name' | 'bank_sort_code' | 'bank_account_number'
  | 'emergency_contact' | 'documents_note';

export type DetailKind = 'timestamp' | 'text' | 'date' | 'points' | 'sortcode' | 'account';

export interface DetailField {
  key: DetailKey;
  /** The column heading in the registration form. */
  header: string;
  /** Short label for the panel. */
  label: string;
  kind: DetailKind;
  group: 'Personal' | 'Documents' | 'Licence & cards' | 'Business' | 'Bank' | 'Other';
  /** Other headings accepted on import, lower case. */
  aliases?: string[];
  sensitive?: boolean;
}

export const DETAIL_FIELDS: DetailField[] = [
  { key: 'registered_at', header: 'Timestamp', label: 'Registered', kind: 'timestamp', group: 'Other', aliases: ['registered', 'registered at'] },
  { key: 'address_line', header: 'First line of address and Town/City', label: 'Address and town', kind: 'text', group: 'Personal', aliases: ['address', 'address line'] },
  { key: 'post_code', header: 'Post Code', label: 'Post code', kind: 'text', group: 'Personal', aliases: ['postcode'] },
  { key: 'national_insurance_number', header: 'National Insurance Number', label: 'National Insurance no.', kind: 'text', group: 'Documents', aliases: ['ni number', 'national insurance'], sensitive: true },
  { key: 'driving_licence_number', header: 'Driving licence number', label: 'Driving licence no.', kind: 'text', group: 'Documents', aliases: ['licence number'], sensitive: true },
  { key: 'passport_number', header: 'Passport number', label: 'Passport no.', kind: 'text', group: 'Documents', sensitive: true },
  { key: 'share_code', header: 'Share code', label: 'Share code', kind: 'text', group: 'Documents', sensitive: true },
  { key: 'ce_licence_date', header: 'When did you get your C+E licence', label: 'C+E licence obtained', kind: 'date', group: 'Licence & cards', aliases: ['c+e licence obtained'] },
  { key: 'licence_valid_from', header: 'Valid from', label: 'Licence valid from', kind: 'date', group: 'Licence & cards', aliases: ['licence valid from'] },
  { key: 'licence_expiry_date', header: 'Expiry date', label: 'Licence expiry', kind: 'date', group: 'Licence & cards', aliases: ['licence expiry date', 'licence expiry'] },
  { key: 'cpc_valid_from', header: 'CPC Valid from', label: 'CPC valid from', kind: 'date', group: 'Licence & cards' },
  { key: 'cpc_expiry_date', header: 'CPC Expiry date', label: 'CPC expiry', kind: 'date', group: 'Licence & cards', aliases: ['cpc expiry'] },
  { key: 'driver_card_expiry_date', header: 'Driver card expiry date', label: 'Driver card expiry', kind: 'date', group: 'Licence & cards', aliases: ['driver card expiy date', 'driver card expiry'] },
  { key: 'licence_points', header: 'How many points you have on your licence', label: 'Licence points', kind: 'points', group: 'Licence & cards', aliases: ['licence points', 'points'] },
  { key: 'employment_type', header: 'Do you have LTD or self employed?', label: 'LTD or self-employed', kind: 'text', group: 'Business', aliases: ['employment type'] },
  { key: 'company_or_utr', header: 'Company name and number or UTR if you are self employed', label: 'Company name and number / UTR', kind: 'text', group: 'Business', aliases: ['company / utr', 'utr'] },
  { key: 'vat_registered', header: 'Are you VAT registered?', label: 'VAT registered', kind: 'text', group: 'Business', aliases: ['vat registered', 'vat'] },
  { key: 'bank_account_name', header: 'Bank details Account name', label: 'Account name', kind: 'text', group: 'Bank', aliases: ['account name'], sensitive: true },
  { key: 'bank_sort_code', header: 'Bank details Sort code', label: 'Sort code', kind: 'sortcode', group: 'Bank', aliases: ['sort code'], sensitive: true },
  { key: 'bank_account_number', header: 'Bank details Account Details', label: 'Account number', kind: 'account', group: 'Bank', aliases: ['account number', 'bank details account number'], sensitive: true },
  { key: 'emergency_contact', header: 'Emergency contact', label: 'Emergency contact', kind: 'text', group: 'Other' },
  { key: 'documents_note', header: 'Please send photos of your Driving Licence, CPC Card, Driver Card to email', label: 'Document photos sent', kind: 'text', group: 'Other', aliases: ['document photos sent'] },
];

/** Headings of the form, in its own order: the identity columns sit between. */
export const FORM_HEADERS: string[] = [
  'Timestamp', 'Email address', 'Name and Surname', 'Phone number',
  ...DETAIL_FIELDS.slice(1).map(f => f.header),
];

/** Column values by key. Dates are yyyy-mm-dd; empty fields are left out. */
export type DriverDetails = Partial<Record<DetailKey, string>> & { import_notes?: string };

export const normalizeHeader = (h: string) => h.toLowerCase().replace(/\s+/g, ' ').trim().replace(/\s*[?:]+$/, '');

/** Which column of the file holds each field. */
export function mapDetailColumns(headers: string[]): Partial<Record<DetailKey, number>> {
  const norm = headers.map(normalizeHeader);
  const out: Partial<Record<DetailKey, number>> = {};
  for (const f of DETAIL_FIELDS) {
    const names = [normalizeHeader(f.header), ...(f.aliases ?? [])];
    let i = norm.findIndex(h => names.includes(h));
    // The photos heading carries an e-mail address, which differs by company.
    if (i < 0 && f.key === 'documents_note') i = norm.findIndex(h => h.startsWith('please send photos'));
    if (i >= 0) out[f.key] = i;
  }
  return out;
}

const pad = (n: number) => String(n).padStart(2, '0');

function validDate(y: number, m: number, d: number): string | null {
  if (y < 1940 || y > 2100) return null;
  const t = new Date(Date.UTC(y, m - 1, d));
  if (t.getUTCFullYear() !== y || t.getUTCMonth() !== m - 1 || t.getUTCDate() !== d) return null;
  return `${y}-${pad(m)}-${pad(d)}`;
}

/** Excel stores a date as days since 30 Dec 1899. */
function fromSerial(n: number): Date {
  return new Date(Date.UTC(1899, 11, 30) + Math.round(n * 86400000));
}

/** A UK date (day first), an ISO date or a spreadsheet serial number. */
export function parseDate(raw: unknown): string | null {
  if (typeof raw === 'number') {
    const t = fromSerial(raw);
    return validDate(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
  }
  const s = String(raw ?? '').trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T].*)?$/);
  if (m) return validDate(+m[1], +m[2], +m[3]);
  m = s.match(/^(\d{1,2})\s*[/.-]\s*(\d{1,2})\s*[/.-]\s*(\d{2}|\d{4})(?:\s.*)?$/);
  // "25" means 2025; a mistyped "0025" is left for someone to check.
  return m ? validDate(m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]), +m[2], +m[1]) : null;
}

function parseTimestamp(raw: unknown): string | null {
  const day = parseDate(raw);
  if (!day) return null;
  let h = 12, min = 0, sec = 0;
  if (typeof raw === 'number') {
    const t = fromSerial(raw);
    h = t.getUTCHours(); min = t.getUTCMinutes(); sec = t.getUTCSeconds();
  } else {
    const m = String(raw).match(/\s(\d{1,2}):(\d{2})(?::(\d{2}))?/);
    if (m) { h = +m[1]; min = +m[2]; sec = +(m[3] ?? 0); }
  }
  const [y, mo, d] = day.split('-').map(Number);
  const local = new Date(y, mo - 1, d, h, min, sec);
  return Number.isNaN(local.getTime()) ? null : local.toISOString();
}

/** A UK mobile typed into a number cell loses its leading zero. */
export function cleanPhone(raw: unknown): string {
  const s = String(raw ?? '').trim();
  return /^7\d{9}$/.test(s) ? `0${s}` : s;
}

/**
 * One cell of the file, as it will be stored. `raw` is the cell's value and
 * `text` what the spreadsheet shows. A value that can't be read is not
 * guessed: it comes back as a note for someone to check.
 */
export function readCell(field: DetailField, raw: unknown, text: string): { value?: string; note?: string } {
  const shown = text.trim();
  if (!shown && (raw === '' || raw === undefined || raw === null)) return {};
  const bad = { note: `${field.label}: "${shown}" needs checking` };
  switch (field.kind) {
    case 'timestamp': {
      const v = parseTimestamp(raw);
      return v ? { value: v } : bad;
    }
    case 'date': {
      const v = parseDate(raw);
      return v ? { value: v } : bad;
    }
    case 'points': {
      if (/^(no|none|nil|zero)$/i.test(shown)) return { value: '0' };
      return /^\d{1,2}$/.test(shown) ? { value: String(Number(shown)) } : bad;
    }
    case 'sortcode': {
      const digits = shown.replace(/[\s-]/g, '');
      if (typeof raw === 'number' && /^\d{1,6}$/.test(digits)) {
        return { value: digits.padStart(6, '0').replace(/(\d\d)(\d\d)(\d\d)/, '$1-$2-$3') };
      }
      return /^\d{6}$/.test(digits)
        ? { value: digits.replace(/(\d\d)(\d\d)(\d\d)/, '$1-$2-$3') }
        : { value: shown, note: bad.note };
    }
    case 'account': {
      const digits = typeof raw === 'number' && /^\d{1,8}$/.test(shown) ? shown.padStart(8, '0') : shown;
      return /^\d{8}$/.test(digits.replace(/\s/g, '')) ? { value: digits.replace(/\s/g, '') } : { value: shown, note: bad.note };
    }
    default:
      return { value: shown };
  }
}

/** How a stored value reads on screen and in the export. */
export function showValue(field: DetailField, value: string | null | undefined): string {
  if (value === null || value === undefined || value === '') return '';
  if (field.kind === 'date') {
    const [y, m, d] = value.slice(0, 10).split('-');
    return `${d}/${m}/${y}`;
  }
  if (field.kind === 'timestamp') {
    const t = new Date(value);
    return Number.isNaN(t.getTime()) ? value : `${pad(t.getDate())}/${pad(t.getMonth() + 1)}/${t.getFullYear()} ${pad(t.getHours())}:${pad(t.getMinutes())}:${pad(t.getSeconds())}`;
  }
  return String(value);
}

function fromRow(row: Record<string, unknown>): DriverDetails {
  const out: DriverDetails = {};
  for (const f of DETAIL_FIELDS) {
    const v = row[f.key];
    if (v !== null && v !== undefined && v !== '') out[f.key] = String(v);
  }
  if (row.import_notes) out.import_notes = String(row.import_notes);
  return out;
}

export async function loadDriverDetails(db: SupabaseClient, driverId: string): Promise<DriverDetails> {
  const { data, error } = await db.from('driver_details').select('*').eq('driver_id', driverId).maybeSingle();
  if (error) throw error;
  return data ? fromRow(data) : {};
}

export async function loadAllDriverDetails(db: SupabaseClient, organizationId: string): Promise<Record<string, DriverDetails>> {
  const out: Record<string, DriverDetails> = {};
  const size = 1000;
  for (let from = 0; ; from += size) {
    const { data, error } = await db.from('driver_details').select('*')
      .eq('organization_id', organizationId).order('driver_id').range(from, from + size - 1);
    if (error) throw error;
    for (const row of data ?? []) out[row.driver_id as string] = fromRow(row);
    if (!data || data.length < size) return out;
  }
}

/**
 * Saves one driver's details. `replace` writes every field (the edit form,
 * where an emptied box means "remove"); otherwise only the filled ones are
 * written, so an import never wipes what is already stored.
 */
export async function saveDriverDetails(
  db: SupabaseClient, organizationId: string, driverId: string, details: DriverDetails, replace = false,
): Promise<void> {
  const row: Record<string, unknown> = { driver_id: driverId, organization_id: organizationId };
  for (const f of DETAIL_FIELDS) {
    const v = details[f.key]?.trim();
    if (v) row[f.key] = f.kind === 'points' ? Number(v) : v;
    else if (replace && f.key !== 'registered_at') row[f.key] = null;
  }
  if (replace) row.import_notes = null;
  else if (details.import_notes) row.import_notes = details.import_notes;
  const { error } = await db.from('driver_details').upsert(row, { onConflict: 'driver_id' });
  if (error) throw error;
}

export const hasDetails = (d: DriverDetails) => DETAIL_FIELDS.some(f => d[f.key]?.trim());

/** The edit form's checks: the two number fields the database is strict about. */
export function detailsProblem(d: DriverDetails): string | null {
  const points = d.licence_points?.trim();
  if (points && !/^\d{1,2}$/.test(points)) return 'Licence points must be a number from 0 to 99.';
  return null;
}
