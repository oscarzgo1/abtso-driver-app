import type { ReactNode } from 'react';
import { X } from 'lucide-react';

// One alert as a row: a tinted icon tile, a bold title with a quiet line of
// detail under it, how long ago it started, and up to two buttons (a light
// one for the quick action, a dark one for where it takes you). Every alert
// type in the Alert Panel uses this, so the whole list reads the same.

export type AlertTone = 'red' | 'amber' | 'blue' | 'green' | 'grey';

export interface AlertRowAction {
  label: string;
  icon?: ReactNode;
  onClick?: () => void;
  href?: string;
  disabled?: boolean;
  /** secondary = light, primary = dark, ghost = plain text link */
  variant?: 'secondary' | 'primary' | 'ghost';
}

export interface AlertRowProps {
  tone: AlertTone;
  icon: ReactNode;
  title: string;
  subtitle?: ReactNode;
  /** "NOW", "58 MIN", "2 H" */
  age?: string;
  actions?: AlertRowAction[];
  /** extra content under the row (a signature, a reason, a form) */
  detail?: ReactNode;
  /** a soft pulse for something that needs eyes right now (SOS) */
  pulse?: boolean;
  /** an alert that is already dealt with */
  muted?: boolean;
  /** small cross that appears on hover */
  onDismiss?: () => void;
}

function ActionButton({ a }: { a: AlertRowAction }) {
  const cls = `ar-btn ar-btn--${a.variant ?? 'secondary'}`;
  if (a.href) {
    return (
      <a className={cls} href={a.href} target="_blank" rel="noopener noreferrer">
        {a.icon}{a.label}
      </a>
    );
  }
  return (
    <button type="button" className={cls} onClick={a.onClick} disabled={a.disabled}>
      {a.icon}{a.label}
    </button>
  );
}

export function AlertRow({ tone, icon, title, subtitle, age, actions = [], detail, pulse, muted, onDismiss }: AlertRowProps) {
  return (
    <div className={`ar-card ar-tone--${tone}${pulse ? ' ar-card--pulse' : ''}${muted ? ' ar-card--muted' : ''}`}>
      <div className="ar-row">
        <span className="ar-icon" aria-hidden="true">{icon}</span>
        <div className="ar-text">
          <p className="ar-title">{title}</p>
          {subtitle && <p className="ar-sub">{subtitle}</p>}
        </div>
        {age && <span className="ar-age">{age}</span>}
        {actions.length > 0 && (
          <div className="ar-actions">
            {actions.map(a => <ActionButton key={a.label} a={a} />)}
          </div>
        )}
        {onDismiss && (
          <button type="button" className="ar-x" onClick={onDismiss} aria-label="Dismiss" title="Dismiss">
            <X size={13} />
          </button>
        )}
      </div>
      {detail && <div className="ar-detail">{detail}</div>}
    </div>
  );
}

export default AlertRow;
