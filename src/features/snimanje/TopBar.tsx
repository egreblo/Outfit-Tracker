import { Link } from 'react-router-dom';
import { Icon } from '@/ui/Icon';
import { DAILY_GOAL } from './wizard';
import styles from './snimanje.module.css';

interface TopBarProps {
  /** Koliko je komada danas dodano. */
  count: number;
  /** Naziv radnje tipke ✕ (ovisi o koraku: zatvori / odustani / natrag na kameru). */
  closeLabel: string;
  onClose: () => void;
}

/** Gornja traka: ✕, brojač "7 od 10 danas", "Gotovo" i traka napretka. */
export function TopBar({ count, closeLabel, onClose }: TopBarProps) {
  const reached = count >= DAILY_GOAL;
  return (
    <header className={styles.topBar}>
      <div className={styles.topRow}>
        <button type="button" className={styles.close} aria-label={closeLabel} onClick={onClose}>
          <Icon name="close" size={24} />
        </button>
        <div className={styles.counter} aria-live="polite">
          {reached ? `${count} danas · cilj postignut` : `${count} od ${DAILY_GOAL} danas`}
        </div>
        <Link to="/ormar" className={styles.done}>
          Gotovo
        </Link>
      </div>
      <div className={styles.progress} role="progressbar" aria-label="Dnevni cilj" aria-valuemin={0} aria-valuemax={DAILY_GOAL} aria-valuenow={Math.min(count, DAILY_GOAL)}>
        <div className={styles.progressFill} style={{ width: `${Math.min(100, (count / DAILY_GOAL) * 100)}%` }} />
      </div>
    </header>
  );
}
