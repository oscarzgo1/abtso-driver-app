import { useState } from 'react';
import { X, UploadCloud, FileSpreadsheet, CircleCheck, AlertTriangle } from 'lucide-react';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { supabase, isMockMode } from '../App';
import {
  DETAIL_FIELDS, FORM_HEADERS, cleanPhone, hasDetails, mapDetailColumns, normalizeHeader,
  readCell, saveDriverDetails, type DriverDetails,
} from '../lib/driver-details';

// ============================================================
// Driver Bulk Import — reads a company's existing driver
// spreadsheet (CSV/XLSX) and creates one real driver account per
// row via the same 'create-driver' Edge Function the single "Add
// Employee" form uses (so each row also gets a real Supabase Auth
// user, not just a bare drivers-table row).
//
// Column detection is alias-based, same approach as
// CarrierSettlementImportModal — the uploaded file's headers are
// matched case/whitespace-insensitively against a list of likely
// names per field, so "Name" / "Full Name" / "Employee Name" all
// resolve to the same thing without the admin picking a preset.
//
// Sign-in (migration 107): every driver needs their own e-mail
// address — the app sends the sign-in code there, so there are no PINs
// or activation codes to hand out.
//
// The company's "Driver registration form" (Google Sheets, downloaded as
// .xlsx or .csv) can be dropped in as it is: its columns are read by
// heading (lib/driver-details.ts). Someone who filled the form in more
// than once becomes one driver, the newest answer winning. A driver
// already in the database (same e-mail) gets their details updated;
// their name, sign-in and pay are left alone.
// ============================================================

interface FieldAliases {
  full_name: string[];
  email: string[];
  phone: string[];
  driver_id: string[];
  profession: string[];
  rate_type: string[];
  base_rate: string[];
  agency: string[];
}

const ALIASES: FieldAliases = {
  full_name: ['name and surname', 'full name', 'name', 'employee name', 'driver name'],
  email: ['email', 'e-mail', 'email address', 'e-mail address', 'mail'],
  phone: ['phone', 'phone number', 'mobile', 'mobile number', 'contact number'],
  driver_id: ['driver id', 'driver_id', 'username', 'employee id', 'employee code', 'id', 'code'],
  profession: ['role', 'profession', 'position', 'job title'],
  rate_type: ['rate type'],
  base_rate: ['rate', 'base rate', 'hourly rate', 'pay rate', 'day rate'],
  agency: ['agency', 'supplier', 'agency name', 'agency / supplier'],
};

const VALID_PROFESSIONS = ['driver', 'mechanic', 'logistics'];

interface ParsedDriverRow {
  rowIndex: number;
  full_name: string;
  email: string;
  phone: string;
  driver_id: string;
  profession: string;
  rate_type: 'Hourly' | 'Fixed Shift Rate (Day Rate)';
  /** null when the file gives no rate: the default chosen on screen applies. */
  base_rate: number | null;
  agency_name: string;
  details: DriverDetails;
  /** How many rows of the file were merged into this one. */
  copies: number;
  /** Set when this e-mail is already in the database. */
  existingId: string | null;
}

interface ImportOutcome {
  driver_id: string;
  full_name: string;
  email: string;
  ok: boolean;
  updated?: boolean;
  reason?: string;
}

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function findColumn(headers: string[], aliases: string[]): number {
  const normalized = headers.map(normalizeHeader);
  for (const alias of aliases) {
    const i = normalized.indexOf(alias);
    if (i >= 0) return i;
  }
  return -1;
}

// Same slugify rule the single Add Employee form uses for its
// auto-generated username, so a bulk-imported driver_id looks
// exactly like one a human typed in here by hand.
function slugifyDriverId(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/ł/g, 'l')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, '.')
    .replace(/[^a-z0-9.]/g, '');
}

/** A sheet as rows of cells: the stored value, and the text the sheet shows. */
export interface Grid { raw: unknown[][]; text: string[][] }

const looksLikeDriverList = (headers: string[]) =>
  findColumn(headers, ALIASES.full_name) >= 0 && findColumn(headers, ALIASES.email) >= 0;

async function readGrid(file: File): Promise<Grid> {
  if (!/\.xlsx?$/i.test(file.name)) {
    const rows = Papa.parse<string[]>(await file.text(), { skipEmptyLines: 'greedy' }).data;
    return { raw: rows, text: rows };
  }
  const workbook = XLSX.read(new Uint8Array(await file.arrayBuffer()), { type: 'array' });
  // The registration workbook has other tabs too: take the driver list.
  const isDrivers = (n: string) => Number(/^drivers$/i.test(n.trim()));
  const names = [...workbook.SheetNames].sort((a, b) => isDrivers(b) - isDrivers(a));
  const read = (name: string): Grid => {
    const sheet = workbook.Sheets[name];
    const options = { header: 1, defval: '', blankrows: false } as const;
    return {
      raw: XLSX.utils.sheet_to_json<unknown[]>(sheet, { ...options, raw: true }),
      text: XLSX.utils.sheet_to_json<string[]>(sheet, { ...options, raw: false }),
    };
  };
  for (const name of names) {
    const grid = read(name);
    if (grid.text.length > 0 && looksLikeDriverList(grid.text[0].map(String))) return grid;
  }
  return read(names[0]);
}

function parseDriverRows(grid: Grid, existing: ExistingEmployee[]): ParsedDriverRow[] {
  const headers = (grid.text[0] ?? []).map(String);
  const col = Object.fromEntries(
    (Object.keys(ALIASES) as (keyof FieldAliases)[]).map(k => [k, findColumn(headers, ALIASES[k])]),
  ) as Record<keyof FieldAliases, number>;
  if (col.full_name < 0) throw new Error('Couldn\'t find a name column: expected a heading like "Name and Surname" or "Full Name".');
  if (col.email < 0 || col.phone < 0) throw new Error('The file needs an e-mail and a phone column. Download the template to see the columns.');
  const detailCols = mapDetailColumns(headers);

  const entries = grid.text.slice(1).map((cells, n) => {
    const raw = grid.raw[n + 1] ?? [];
    const text = (i: number) => (i < 0 ? '' : String(cells[i] ?? '').trim());
    const details: DriverDetails = {};
    const notes: string[] = [];
    for (const field of DETAIL_FIELDS) {
      const i = detailCols[field.key];
      if (i === undefined) continue;
      const cell = readCell(field, raw[i], String(cells[i] ?? ''));
      if (cell.value) details[field.key] = cell.value;
      if (cell.note) notes.push(cell.note);
    }
    if (notes.length) details.import_notes = notes.join('; ');

    const rawProfession = text(col.profession).toLowerCase();
    const rate_type: ParsedDriverRow['rate_type'] = text(col.rate_type).toLowerCase().startsWith('fixed') ? 'Fixed Shift Rate (Day Rate)' : 'Hourly';
    const rawRate = text(col.base_rate).replace(/[£,\s]/g, '');
    return {
      order: n,
      full_name: text(col.full_name).replace(/\s+/g, ' '),
      email: text(col.email).toLowerCase().replace(/\s+/g, ''),
      phone: cleanPhone(text(col.phone)),
      driver_id: text(col.driver_id),
      profession: VALID_PROFESSIONS.includes(rawProfession) ? rawProfession : 'driver',
      rate_type,
      base_rate: rawRate && !Number.isNaN(Number(rawRate)) ? Number(rawRate) : null,
      agency_name: text(col.agency) || 'Direct',
      details,
    };
  }).filter(e => e.full_name || e.email);

  // One person per e-mail: oldest answer first, so that later ones overwrite.
  entries.sort((a, b) => (a.details.registered_at ?? '').localeCompare(b.details.registered_at ?? '') || a.order - b.order);
  const people = new Map<string, (typeof entries)[number] & { copies: number }>();
  for (const e of entries) {
    const key = EMAIL_RE.test(e.email) ? e.email : `row-${e.order}`;
    const before = people.get(key);
    people.set(key, !before ? { ...e, copies: 1 } : {
      ...e,
      order: before.order,
      full_name: e.full_name || before.full_name,
      phone: e.phone || before.phone,
      driver_id: e.driver_id || before.driver_id,
      base_rate: e.base_rate ?? before.base_rate,
      details: { ...before.details, ...e.details, import_notes: e.details.import_notes },
      copies: before.copies + 1,
    });
  }

  const byEmail = new Map(existing.filter(x => x.email).map(x => [x.email!.toLowerCase(), x]));
  const usedIds = new Set(existing.map(x => x.driver_id.toUpperCase()));
  return [...people.values()].sort((a, b) => a.order - b.order).map(({ order, ...person }) => {
    const known = byEmail.get(person.email);
    let driver_id = known?.driver_id ?? slugifyDriverId(person.driver_id || person.full_name);
    if (!known) {
      // Two people can share a name: number the repeat.
      const base = driver_id;
      for (let n = 2; usedIds.has(driver_id.toUpperCase()); n += 1) driver_id = `${base}${n}`;
      usedIds.add(driver_id.toUpperCase());
    }
    return { ...person, rowIndex: order, driver_id, existingId: known?.id ?? null };
  });
}

/** The template's columns: the registration form's own, then pay and access. */
const EXTRA_COLUMNS = ['Role', 'Driver ID', 'Rate Type', 'Base Rate', 'Agency'];
const TEMPLATE_HEADERS = [...FORM_HEADERS, ...EXTRA_COLUMNS];

const SAMPLE_ROW: Record<string, string> = {
  'Email address': 'john.jones@example.com',
  'Name and Surname': 'John Jones',
  'Phone number': '07700 900100',
  'Post Code': 'DN1 1AA',
  'CPC Expiry date': '31/12/2029',
  'Role': 'driver',
  'Rate Type': 'Hourly',
  'Base Rate': '16.00',
  'Agency': 'Direct',
};

export interface ExistingEmployee { id: string; driver_id: string; email?: string | null }

interface DriverBulkImportModalProps {
  organizationId: string | null;
  existing: ExistingEmployee[];
  /** Payroll admins only: the documents, licence and bank columns. */
  canSaveDetails: boolean;
  onClose: () => void;
  onImported: () => void;
}

export default function DriverBulkImportModal({ organizationId, existing, canSaveDetails, onClose, onImported }: DriverBulkImportModalProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [rows, setRows] = useState<ParsedDriverRow[] | null>(null);
  const [error, setError] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [importProgress, setImportProgress] = useState(0);
  const [outcomes, setOutcomes] = useState<ImportOutcome[] | null>(null);
  const [defaultRate, setDefaultRate] = useState('16.00');

  const existingIdSet = new Set(existing.map(e => e.driver_id.toUpperCase()));

  const idIsTaken = (row: ParsedDriverRow) =>
    !row.existingId && (
      existingIdSet.has(row.driver_id.toUpperCase()) ||
      (rows?.some(r => r.rowIndex !== row.rowIndex && r.driver_id.toUpperCase() === row.driver_id.toUpperCase()) ?? false));

  const processFile = async (file: File) => {
    setError('');
    setIsProcessing(true);
    setFileName(file.name);
    try {
      const parsed = parseDriverRows(await readGrid(file), existing);
      if (parsed.length === 0) setError('That file has no rows with a name or e-mail.');
      else setRows(parsed);
    } catch (err: any) {
      setError(err?.message ?? 'Could not read this file.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };

  const updateRow = (rowIndex: number, patch: Partial<ParsedDriverRow>) => {
    setRows(prev => prev ? prev.map(r => (r.rowIndex === rowIndex ? { ...r, ...patch } : r)) : prev);
  };

  const rowProblem = (row: ParsedDriverRow): string | null => {
    if (!row.email) return 'E-mail missing';
    if (!EMAIL_RE.test(row.email)) return 'Not a valid e-mail';
    if (row.existingId) {
      if (!canSaveDetails) return 'Already in the database';
      return hasDetails(row.details) ? null : 'Already in the database, nothing new';
    }
    if (!row.full_name) return 'Name missing';
    if (!row.phone) return 'Phone missing';
    return null;
  };

  const readyRows = (rows ?? []).filter(r => !idIsTaken(r) && r.driver_id.length > 0 && !rowProblem(r));
  const newCount = readyRows.filter(r => !r.existingId).length;
  const updateCount = readyRows.length - newCount;
  const blockedCount = (rows?.length ?? 0) - readyRows.length;
  const mergedCount = (rows ?? []).reduce((sum, r) => sum + r.copies - 1, 0);
  const withoutRate = readyRows.filter(r => !r.existingId && r.base_rate === null).length;
  const rateOf = (row: ParsedDriverRow) =>
    row.base_rate ?? (Number(defaultRate) > 0 ? Number(defaultRate) : 16);
  // Two rows with one name and two e-mails are often one person with a typo.
  const sameName = (row: ParsedDriverRow) =>
    rows?.some(r => r.rowIndex !== row.rowIndex && r.full_name.toLowerCase() === row.full_name.toLowerCase()) ?? false;

  const functionError = async (data: any, fnError: any): Promise<string> => {
    let msg = data?.error ?? fnError?.message ?? 'Unknown error';
    try {
      const body = await fnError?.context?.json?.();
      if (body?.error) msg = body.error;
    } catch (_) {}
    return msg;
  };

  const confirmImport = async () => {
    if (isMockMode || !supabase || !rows || !organizationId) return;
    setIsImporting(true);
    setError('');
    setImportProgress(0);
    const results: ImportOutcome[] = [];

    for (const row of readyRows) {
      const who = { driver_id: row.driver_id, full_name: row.full_name, email: row.email };
      try {
        if (row.existingId) {
          await saveDriverDetails(supabase, organizationId, row.existingId, row.details);
          results.push({ ...who, ok: true, updated: true });
        } else {
          const { data, error: fnError } = await supabase.functions.invoke('create-driver', {
            body: { driver_id: row.driver_id, full_name: row.full_name, email: row.email, phone: row.phone },
          });
          if (fnError || data?.error) {
            results.push({ ...who, ok: false, reason: await functionError(data, fnError) });
          } else {
            const id: string = data.driver.id;
            const problems: string[] = [];
            const isFixed = row.rate_type === 'Fixed Shift Rate (Day Rate)';
            const rate = rateOf(row);
            const { error: rateError } = await supabase.from('drivers').update({
              profession: row.profession,
              agency_name: row.agency_name,
              rate_type: row.rate_type,
              fixed_rate: isFixed ? rate : null,
              mon_fri_rate: rate,
              saturday_rate: rate,
              sunday_rate: rate,
              hourly_rate: rate,
            }).eq('id', id);
            if (rateError) problems.push(`pay not saved (${rateError.message})`);
            if (canSaveDetails && hasDetails(row.details)) {
              try {
                await saveDriverDetails(supabase, organizationId, id, row.details);
              } catch (e: any) {
                problems.push(`details not saved (${e?.message ?? 'unknown error'}), import the file again to add them`);
              }
            }
            results.push({ ...who, ok: true, reason: problems.length ? `Account created, but ${problems.join('; ')}` : undefined });
          }
        }
      } catch (err: any) {
        results.push({ ...who, ok: false, reason: err?.message ?? 'Connection error' });
      }
      setImportProgress(results.length);
    }

    setOutcomes(results);
    setIsImporting(false);
    if (results.some(r => r.ok)) onImported();
  };

  const downloadSample = () => {
    const sheet = XLSX.utils.aoa_to_sheet([TEMPLATE_HEADERS, TEMPLATE_HEADERS.map(h => SAMPLE_ROW[h] ?? '')]);
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, sheet, 'Drivers');
    XLSX.writeFile(book, 'driver-import-template.xlsx');
  };

  const createdCount = outcomes?.filter(o => o.ok && !o.updated).length ?? 0;
  const updatedCount = outcomes?.filter(o => o.ok && o.updated).length ?? 0;
  const failCount = outcomes?.filter(o => !o.ok).length ?? 0;
  const attention = outcomes?.filter(o => !o.ok || o.reason) ?? [];

  return (
    <>
      <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 998 }} onClick={onClose} />
      <div
        className="glass-panel"
        style={{
          position: 'fixed', top: '5vh', left: '50%', transform: 'translateX(-50%)',
          width: 'min(920px, 92vw)', maxHeight: '90vh', overflowY: 'auto', zIndex: 999,
          borderRadius: '14px', padding: '24px', background: 'var(--card-bg)',
        }}
      >
        <div className="flex items-center justify-between mb-16">
          <h3 className="text-lg font-black text-primary m-0 flex items-center" style={{ gap: '8px' }}>
            <FileSpreadsheet size={20} color="#CC0000" />
            Import Data
          </h3>
          <button type="button" onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--charcoal-light)' }}>
            <X size={18} />
          </button>
        </div>

        {error && <div className="login-notice login-notice--error mb-16">{error}</div>}

        {outcomes ? (
          <div className="py-8">
            <div className="text-center mb-16">
              <CircleCheck size={40} color="#10B981" style={{ marginBottom: '12px' }} />
              <p className="text-md font-bold text-primary m-0">
                {createdCount} driver{createdCount === 1 ? '' : 's'} created{updatedCount > 0 ? `, ${updatedCount} updated` : ''}{failCount > 0 ? `, ${failCount} failed` : ''}
              </p>
            </div>

            {createdCount > 0 && (
              <p className="text-sm text-muted text-center mb-16">
                They can sign in to the app straight away: they enter their e-mail and get a code. No PINs or activation codes.
              </p>
            )}

            {attention.length > 0 && (
              <div className="table-container mb-16">
                <table className="data-table">
                  <thead><tr><th>Driver ID</th><th>Name</th><th>Reason</th></tr></thead>
                  <tbody>
                    {attention.map(o => (
                      <tr key={o.email}>
                        <td className="font-mono">{o.driver_id}</td>
                        <td>{o.full_name}</td>
                        <td className="text-xs" style={{ color: '#E65100' }}>{o.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="flex justify-end">
              <button type="button" onClick={onClose} className="btn btn-primary">Done</button>
            </div>
          </div>
        ) : !rows ? (
          <>
            <div className="flex items-center justify-between mb-8" style={{ gap: '12px' }}>
              <p className="text-xs text-muted m-0">Drop in the driver registration form as it is (.xlsx or .csv downloaded from Google Sheets). Every driver needs their own e-mail: that's where the app sends the sign-in code.</p>
              <button type="button" onClick={downloadSample} className="text-xs font-bold" style={{ background: 'none', border: 'none', color: 'var(--brand-red)', cursor: 'pointer', padding: 0, whiteSpace: 'nowrap' }}>
                Download template
              </button>
            </div>

            <div className="mb-8" style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {TEMPLATE_HEADERS.map((name, i) => (
                <span key={name} className="text-xs" style={{ border: '1px solid var(--border-color)', borderRadius: '6px', padding: '3px 8px', color: 'var(--charcoal-mid)' }}>{i + 1}. {name}</span>
              ))}
            </div>
            <p className="text-xs text-muted mb-12">The last five are optional extras for pay and role. Name, e-mail and phone are required.{canSaveDetails ? '' : ' Documents, licence and bank columns are saved only when a Payroll Admin imports.'}</p>

            <div
              onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
              onDragLeave={() => setIsDragOver(false)}
              onDrop={handleDrop}
              style={{
                border: `2px dashed ${isDragOver ? 'var(--brand-red)' : 'var(--border-color)'}`,
                borderRadius: '12px', padding: '40px 20px', textAlign: 'center',
                background: isDragOver ? 'var(--brand-red-light)' : 'transparent',
              }}
            >
              <UploadCloud size={32} color={isDragOver ? '#CC0000' : '#94A3B8'} style={{ marginBottom: '10px' }} />
              <p className="text-sm font-bold text-primary m-0">Drag &amp; drop your driver list here</p>
              <p className="text-xs text-muted mb-16">.xlsx or .csv</p>
              <label className="btn btn-secondary" style={{ cursor: 'pointer', display: 'inline-flex' }}>
                {isProcessing ? 'Reading…' : 'Choose File'}
                <input
                  type="file"
                  accept=".csv,.xlsx,.xls"
                  hidden
                  disabled={isProcessing}
                  onChange={(e) => { const f = e.target.files?.[0]; if (f) processFile(f); }}
                />
              </label>
              {fileName && <p className="text-xs text-muted mt-8">{fileName}</p>}
            </div>
          </>
        ) : (
          <>
            <div className="mb-16" style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <span className="flex items-center text-xs font-bold" style={{ gap: '6px', padding: '8px 12px', borderRadius: '8px', background: 'rgba(46,125,50,0.08)', color: '#2E7D32' }}>
                <CircleCheck size={14} />
                {newCount} new driver{newCount === 1 ? '' : 's'}{updateCount > 0 ? `, ${updateCount} to update` : ''}
              </span>
              {mergedCount > 0 && (
                <span className="text-xs font-bold" style={{ padding: '8px 12px', borderRadius: '8px', background: 'var(--card-bg-hover)', color: 'var(--charcoal-mid)' }}>
                  {mergedCount} repeated answer{mergedCount === 1 ? '' : 's'} merged (newest kept)
                </span>
              )}
              {blockedCount > 0 && (
                <span className="flex items-center text-xs font-bold" style={{ gap: '6px', padding: '8px 12px', borderRadius: '8px', background: 'rgba(230,81,0,0.08)', color: '#E65100' }}>
                  <AlertTriangle size={14} />
                  {blockedCount} row{blockedCount === 1 ? '' : 's'} will be skipped — see the notes below
                </span>
              )}
            </div>

            {withoutRate > 0 && (
              <label className="flex items-center text-xs mb-12" style={{ gap: '8px', flexWrap: 'wrap' }}>
                <span>{withoutRate} new driver{withoutRate === 1 ? ' has' : 's have'} no pay rate in the file. Use £</span>
                <input type="number" step="0.50" min="0" className="input-field" style={{ width: '90px', padding: '4px 8px' }} value={defaultRate} onChange={e => setDefaultRate(e.target.value)} />
                <span>for them (change each one later in Edit).</span>
              </label>
            )}

            <div className="table-container mb-16">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Driver ID</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Role</th>
                    <th>Rate</th>
                    {canSaveDetails && <th>Details</th>}
                  </tr>
                </thead>
                <tbody>
                  {rows.map(row => {
                    const taken = idIsTaken(row);
                    const filled = DETAIL_FIELDS.filter(f => row.details[f.key]).length;
                    return (
                      <tr key={row.rowIndex}>
                        <td className="text-sm">
                          {row.full_name}
                          {row.existingId && <span className="text-xs text-muted" style={{ display: 'block' }}>Already in the database: details update only</span>}
                          {sameName(row) && <span className="text-xs" style={{ display: 'block', color: '#E65100' }}>Same name on another row, please check</span>}
                        </td>
                        <td>
                          <input
                            className="input-field font-mono"
                            style={{ width: '140px', fontSize: '12px', padding: '4px 8px', borderColor: taken ? '#E65100' : undefined }}
                            value={row.driver_id}
                            disabled={Boolean(row.existingId)}
                            onChange={(e) => updateRow(row.rowIndex, { driver_id: slugifyDriverId(e.target.value) })}
                          />
                          {taken && (
                            <span className="flex items-center text-xs font-bold mt-4" style={{ gap: '4px', color: '#E65100' }}>
                              <AlertTriangle size={12} /> Already in use
                            </span>
                          )}
                        </td>
                        <td className="text-xs">
                          {row.email || '—'}
                          {rowProblem(row) && (
                            <span className="flex items-center text-xs font-bold mt-4" style={{ gap: '4px', color: '#E65100' }}>
                              <AlertTriangle size={12} /> {rowProblem(row)}
                            </span>
                          )}
                        </td>
                        <td className="font-mono text-xs">{row.phone || '—'}</td>
                        <td className="text-xs">{PROFESSION_DISPLAY(row.profession)}</td>
                        <td className="font-mono text-xs">
                          {row.existingId ? 'unchanged' : `£${rateOf(row).toFixed(2)}${row.rate_type === 'Fixed Shift Rate (Day Rate)' ? '/shift' : '/hr'}`}
                        </td>
                        {canSaveDetails && (
                          <td className="text-xs">
                            {filled} field{filled === 1 ? '' : 's'}
                            {row.details.import_notes && <span style={{ display: 'block', color: '#E65100', maxWidth: '220px' }}>{row.details.import_notes.split('; ').map(n => n.split(':')[0]).join(', ')}: check</span>}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {isImporting && (
              <p className="text-xs text-muted mb-8">Saving driver {importProgress} of {readyRows.length}…</p>
            )}

            <div className="flex items-center justify-between">
              <button type="button" onClick={() => { setRows(null); setFileName(null); }} className="btn btn-secondary" disabled={isImporting}>
                Start Over
              </button>
              <button
                type="button"
                onClick={confirmImport}
                disabled={isImporting || readyRows.length === 0}
                className="btn btn-brand flex items-center"
                style={{ gap: '6px' }}
              >
                {isImporting ? 'Importing…' : `Confirm Import (${readyRows.length})`}
              </button>
            </div>
          </>
        )}
      </div>
    </>
  );
}

function PROFESSION_DISPLAY(p: string): string {
  if (p === 'mechanic') return 'Mechanic';
  if (p === 'logistics') return 'Dispatcher / Logistics';
  return 'Driver';
}
