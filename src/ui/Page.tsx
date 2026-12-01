import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from './Icon';
import { LinkButton } from './Button';
import styles from './Page.module.css';

/** Sadržaj ekrana: razmaci, vertikalni razmak između kartica, prostor za tab traku. */
export function Page({ children, withTabBar = true }: { children: ReactNode; withTabBar?: boolean }) {
  return <main className={`${styles.page} ${withTabBar ? styles.withTabBar : ''}`}>{children}</main>;
}

interface PageHeaderProps {
  title: string;
  /** Poveznica za strelicu "natrag" (ako je zadana). */
  backTo?: string;
  /** Umjesto poveznice: strelica "natrag" koja poziva funkciju (npr. povratak na prethodni korak istog ekrana). */
  onBack?: () => void;
  /** Mali tekst iznad naslova (npr. datum). */
  eyebrow?: string;
  action?: ReactNode;
  size?: 'xl' | 'lg';
}

export function PageHeader({ title, backTo, onBack, eyebrow, action, size = 'xl' }: PageHeaderProps) {
  return (
    <header className={styles.header}>
      <div className={styles.headerMain}>
        {backTo ? (
          <Link to={backTo} aria-label="Natrag" className={styles.back}>
            <Icon name="back" size={24} />
          </Link>
        ) : (
          onBack && (
            <button type="button" aria-label="Natrag" className={styles.back} onClick={onBack}>
              <Icon name="back" size={24} />
            </button>
          )
        )}
        <div className={styles.headerTitle}>
          {eyebrow && <span className="muted" style={{ fontSize: 13, fontWeight: 500 }}>{eyebrow}</span>}
          <h1 className={size === 'xl' ? 'title-xl' : 'title-lg'}>{title}</h1>
        </div>
      </div>
      {action}
    </header>
  );
}

export function Spinner({ label = 'Učitavam…' }: { label?: string }) {
  return (
    <div className={styles.center} role="status">
      <div className={styles.spinner} aria-hidden="true" />
      <span className="muted">{label}</span>
    </div>
  );
}

export function EmptyState({ title, text, actionLabel, actionTo }: { title: string; text?: string; actionLabel?: string; actionTo?: string }) {
  return (
    <div className={`card ${styles.empty}`}>
      <p className="title-md">{title}</p>
      {text && <p className="muted">{text}</p>}
      {actionLabel && actionTo && <LinkButton to={actionTo}>{actionLabel}</LinkButton>}
    </div>
  );
}

export function ErrorNotice({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const message = error instanceof Error ? error.message : 'Nešto je pošlo po zlu.';
  return (
    <div className={`card ${styles.empty}`} role="alert">
      <p className="title-md">Greška</p>
      <p className="muted">{message}</p>
      {onRetry && (
        <button type="button" className={styles.retry} onClick={onRetry}>
          Pokušaj ponovno
        </button>
      )}
    </div>
  );
}
