import { useId, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from 'react';
import styles from './Field.module.css';

interface FieldShellProps {
  label: string;
  hint?: string;
  children: (id: string) => ReactNode;
}

function FieldShell({ label, hint, children }: FieldShellProps) {
  const id = useId();
  return (
    <div className={styles.field}>
      <label htmlFor={id} className="label">
        {label}
        {hint && <span className={styles.hint}> · {hint}</span>}
      </label>
      {children(id)}
    </div>
  );
}

export function TextField({ label, hint, ...rest }: { label: string; hint?: string } & InputHTMLAttributes<HTMLInputElement>) {
  return <FieldShell label={label} hint={hint}>{(id) => <input id={id} className={styles.input} {...rest} />}</FieldShell>;
}

export function TextArea({ label, hint, ...rest }: { label: string; hint?: string } & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <FieldShell label={label} hint={hint}>{(id) => <textarea id={id} className={`${styles.input} ${styles.textarea}`} {...rest} />}</FieldShell>;
}

/**
 * Više polja u istom retku. Jedno uz drugo idu samo kad im ima mjesta, inače jedno ispod drugog, pa se polja
 * (osobito datum) na uskom zaslonu nikad ne preklapaju.
 */
export function FieldRow({ children }: { children: ReactNode }) {
  return <div className={styles.row}>{children}</div>;
}

/** Skupina oznaka s naslovom (za Chip-ove i sl.). */
export function Group({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className={styles.field} role="group" aria-label={label}>
      <div className="label">
        {label}
        {hint && <span className={styles.hint}> · {hint}</span>}
      </div>
      {children}
    </div>
  );
}

/** Prekidač (uključeno/isključeno). */
export function Switch({ checked, onChange, label, description }: { checked: boolean; onChange: (value: boolean) => void; label: string; description?: string }) {
  return (
    <div className={styles.switchRow}>
      <div className={styles.switchText}>
        <span className={styles.switchLabel}>{label}</span>
        {description && <span className="muted" style={{ fontSize: 12 }}>{description}</span>}
      </div>
      <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)} className={`${styles.switch} ${checked ? styles.on : ''}`}>
        <span className={styles.knob} />
      </button>
    </div>
  );
}
