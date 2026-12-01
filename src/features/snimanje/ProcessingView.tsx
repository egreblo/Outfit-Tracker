import styles from './snimanje.module.css';

interface ProcessingViewProps {
  /** Adresa snimljene slike (prikazuje se zatamnjeno u pozadini). */
  previewUrl: string;
  /** Napredak preuzimanja ML modela (samo prvi put), 0–100; null dok se ne zna. */
  progress: number | null;
}

/** Prikaz dok traje uklanjanje pozadine i prepoznavanje boje. */
export function ProcessingView({ previewUrl, progress }: ProcessingViewProps) {
  const downloading = progress !== null && progress < 100;
  return (
    <div className={styles.processing} role="status" aria-live="polite">
      <img src={previewUrl} alt="" />
      <div className={styles.busy}>
        <div className={styles.spinner} aria-hidden="true" />
        <strong>{downloading ? `Preuzimanje modela… ${progress}%` : 'Uklanjanje pozadine…'}</strong>
        <span>{downloading ? 'Model se preuzima samo prvi put.' : 'Boja komada prepoznaje se automatski.'}</span>
      </div>
    </div>
  );
}
