import styles from './snimanje.module.css';

interface ProcessingViewProps {
  /** Adresa slike koja se obrađuje (prikazuje se zatamnjeno u pozadini); null ako je još nema. */
  previewUrl: string | null;
  /** Napredak preuzimanja ML modela (samo prvi put), 0–100; null dok se ne zna. */
  progress: number | null;
  /** Što se radi dok se ništa ne preuzima. */
  title?: string;
  detail?: string;
  /** Ako je zadano, obradu se može preskočiti (skupni unos). */
  onSkip?: () => void;
}

/** Prikaz dok traje uklanjanje pozadine i prepoznavanje boje. */
export function ProcessingView({
  previewUrl,
  progress,
  title = 'Uklanjanje pozadine…',
  detail = 'Boja komada prepoznaje se automatski.',
  onSkip,
}: ProcessingViewProps) {
  const downloading = progress !== null && progress < 100;
  return (
    <div className={styles.processing} role="status" aria-live="polite">
      {previewUrl && <img src={previewUrl} alt="" />}
      <div className={styles.busy}>
        <div className={styles.spinner} aria-hidden="true" />
        <strong>{downloading ? `Preuzimanje modela… ${progress}%` : title}</strong>
        <span>{downloading ? 'Model se preuzima samo prvi put.' : detail}</span>
        {onSkip && (
          <button type="button" className={styles.busyAction} onClick={onSkip}>
            Preskoči ovu sliku
          </button>
        )}
      </div>
    </div>
  );
}
