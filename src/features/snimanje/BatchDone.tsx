import { Link } from 'react-router-dom';
import { Icon } from '@/ui/Icon';
import type { BatchProgress } from './batch';
import styles from './batch.module.css';

interface BatchDoneProps {
  progress: BatchProgress;
  /** Natrag na kameru za novi skupni unos. */
  onAddMore: () => void;
}

/** Završetak skupnog unosa: koliko je komada spremljeno, a koliko preskočeno. */
export function BatchDone({ progress, onAddMore }: BatchDoneProps) {
  return (
    <div className={styles.notice}>
      <span className={styles.noticeIcon} data-tone="ok">
        <Icon name="check" size={32} strokeWidth={2.4} />
      </span>
      <h2 className={styles.noticeTitle}>Skupni unos je gotov</h2>
      <div className={styles.stats}>
        <div className={styles.stat}>
          <span className={styles.statValue}>{progress.saved}</span>
          <span className={styles.statLabel}>spremljeno</span>
        </div>
        {progress.skipped > 0 && (
          <div className={styles.stat}>
            <span className={styles.statValue}>{progress.skipped}</span>
            <span className={styles.statLabel}>preskočeno</span>
          </div>
        )}
      </div>
      <div className={styles.noticeActions}>
        <Link to="/ormar" className={styles.cta}>
          Pogledaj ormar
        </Link>
        <button type="button" className={styles.ghost} onClick={onAddMore}>
          Dodaj još
        </button>
      </div>
    </div>
  );
}
