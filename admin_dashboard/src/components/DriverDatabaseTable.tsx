// The driver database as the registration form lays it out: one row per
// driver, one column per question, in the form's order. Payroll admins only.
import { useEffect, useState } from 'react';
import { Eye, EyeOff, Pencil } from 'lucide-react';
import { supabase } from '../App';
import { DETAIL_FIELDS, loadAllDriverDetails, showValue, type DriverDetails } from '../lib/driver-details';

interface Row { id: string; full_name: string; email?: string | null; phone?: string | null }

export default function DriverDatabaseTable<T extends Row>({ organizationId, employees, version, onEdit }: {
  organizationId: string;
  employees: T[];
  /** Changes when details were saved or imported, to load them again. */
  version: number;
  onEdit: (employee: T) => void;
}) {
  const [details, setDetails] = useState<Record<string, DriverDetails> | null>(null);
  const [error, setError] = useState('');
  const [reveal, setReveal] = useState(false);

  useEffect(() => {
    if (!supabase) { setDetails({}); return; }
    let live = true;
    setError('');
    loadAllDriverDetails(supabase, organizationId)
      .then(d => { if (live) setDetails(d); })
      .catch(e => { if (live) setError(e?.message ?? 'Could not load the driver details.'); });
    return () => { live = false; };
  }, [organizationId, version]);

  if (error) return <div className="login-notice login-notice--error">{error}</div>;
  if (!details) return <p className="text-sm text-muted">Loading the driver database…</p>;

  const columns = DETAIL_FIELDS.filter(f => f.kind !== 'timestamp');
  const cell: React.CSSProperties = { whiteSpace: 'nowrap', fontSize: '12px' };

  return (
    <>
      <div className="flex justify-end mb-8">
        <button type="button" className="payroll-mini-btn" onClick={() => setReveal(r => !r)}>
          {reveal ? <EyeOff size={12} /> : <Eye size={12} />} {reveal ? 'Hide sensitive data' : 'Show sensitive data'}
        </button>
      </div>
      <div className="table-container" style={{ overflowX: 'auto', maxHeight: '70vh' }}>
        <table className="data-table">
          <thead>
            <tr>
              <th>Registered</th>
              <th>Email address</th>
              <th style={{ position: 'sticky', left: 0, zIndex: 2, background: 'var(--card-bg)' }}>Name and Surname</th>
              <th>Phone number</th>
              {columns.map(f => <th key={f.key} style={{ whiteSpace: 'nowrap' }}>{f.label}</th>)}
              <th />
            </tr>
          </thead>
          <tbody>
            {employees.map(e => {
              const d = details[e.id] ?? {};
              return (
                <tr key={e.id}>
                  <td style={cell}>{showValue(DETAIL_FIELDS[0], d.registered_at).slice(0, 10) || '—'}</td>
                  <td style={cell}>{e.email || '—'}</td>
                  <td style={{ ...cell, position: 'sticky', left: 0, background: 'var(--card-bg)', fontWeight: 700 }}>{e.full_name}</td>
                  <td style={cell} className="font-mono">{e.phone || '—'}</td>
                  {columns.map(f => {
                    const v = showValue(f, d[f.key]);
                    return <td key={f.key} style={cell}>{!v ? '—' : f.sensitive && !reveal ? '••••' : v}</td>;
                  })}
                  <td>
                    <button type="button" className="payroll-mini-btn" onClick={() => onEdit(e)}><Pencil size={12} /> Edit</button>
                  </td>
                </tr>
              );
            })}
            {employees.length === 0 && <tr><td colSpan={columns.length + 5} className="text-sm text-muted">No employees to show.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
