import { Link } from 'react-router-dom';
import { Icon } from '@/ui/Icon';
import { formatBatchCounter, type BatchProgress } from './batch';
import { DAILY_GOAL } from './wizard';
import styles from './snimanje.module.css';

interface TopBarProps {
  /** Koliko je komada danas dodano. */
  count: number;
  /** Naziv radnje tipke ✕ (ovisi o koraku: zatvori / odustani / natrag na kameru). */
  closeLabel: string;
  onClose: () => void;
  /** Skupni unos u tijeku: umjesto dnevnog cilja prikazuje se koliko je slika riješeno i koliko ih je ostalo. */
  batch?: BatchProgress;
  /** Ako je zadano, "Gotovo" je gumb (npr. uz potvrdu) umjesto poveznice na ormar. */
  onDone?: () => void;
}

/** Gornja traka: ✕, brojač ("7 od 10 danas" ili "Komad 3 od 12 · još 9"), "Gotovo" i traka napretka. */
export function TopBar({ count, closeLabel, onClose, batch, onDone }: TopBarProps) {
  const reached = count >= DAILY_GOAL;
  const bar = batch
    ? { label: 'Napredak skupnog unosa', max: batch.total, value: batch.handled }
    : { label: 'Dnevni cilj', max: DAILY_GOAL, value: Math.min(count, DAILY_GOAL) };
  const counter = batch ? formatBatchCounter(batch) : reached ? `${count} danas · cilj postignut` : `${count} od ${DAILY_GOAL} danas`;

  return (
    <header className={styles.topBar}>
      <div className={styles.topRow}>
        <button type="button" className={styles.close} aria-label={closeLabel} onClick={onClose}>
          <Icon name="close" size={24} />
        </button>
        <div className={styles.counter} aria-live="polite">
          {counter}
        </div>
        {onDone ? (
          <button type="button" className={styles.done} onClick={onDone}>
            Gotovo
          </button>
        ) : (
          <Link to="/ormar" className={styles.done}>
            Gotovo
          </Link>
        )}
      </div>
      <div className={styles.progress} role="progressbar" aria-label={bar.label} aria-valuemin={0} aria-valuemax={bar.max} aria-valuenow={bar.value}>
        <div className={styles.progressFill} style={{ width: `${bar.max > 0 ? Math.min(100, (bar.value / bar.max) * 100) : 0}%` }} />
      </div>
      {batch && batch.processed < batch.total && (
        <div className={styles.batchLine} role="status">
          Obrada slika: {batch.processed} od {batch.total}
        </div>
      )}
    </header>
  );
}
