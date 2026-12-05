// The registration-form fields of one driver, grouped, for the Add and Edit
// employee dialogs. Shown to payroll admins only.
import { DETAIL_FIELDS, type DetailField, type DriverDetails } from '../lib/driver-details';

const GROUPS: DetailField['group'][] = ['Personal', 'Documents', 'Licence & cards', 'Business', 'Bank', 'Other'];

export default function DriverDetailsFields({ value, onChange }: { value: DriverDetails; onChange: (next: DriverDetails) => void }) {
  return (
    <details className="mb-16" style={{ borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
      <summary className="text-xs font-bold text-muted" style={{ textTransform: 'uppercase', letterSpacing: '0.04em', cursor: 'pointer' }}>
        Registration details (documents, licence, bank)
      </summary>
      {value.import_notes && (
        <p className="text-xs mt-8" style={{ color: '#E65100' }}>Check after import: {value.import_notes}</p>
      )}
      {GROUPS.map(group => (
        <div key={group}>
          <p className="text-xs font-bold text-muted mt-12 mb-8">{group}</p>
          <div className="grid grid-cols-2 gap-8">
            {DETAIL_FIELDS.filter(f => f.group === group && f.kind !== 'timestamp').map(f => (
              <label key={f.key} className="input-group" style={{ margin: 0 }}>
                <span className="input-label">{f.label.toUpperCase()}</span>
                <input
                  type={f.kind === 'date' ? 'date' : 'text'}
                  inputMode={f.kind === 'points' ? 'numeric' : undefined}
                  autoComplete="off"
                  className="input-field"
                  style={{ width: '100%' }}
                  value={value[f.key] ?? ''}
                  onChange={e => onChange({ ...value, [f.key]: e.target.value })}
                />
              </label>
            ))}
          </div>
        </div>
      ))}
    </details>
  );
}
