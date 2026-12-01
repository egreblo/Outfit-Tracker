import { Page, PageHeader } from '@/ui/Page';
import styles from './outfit.module.css';

interface ProcessingViewProps {
  /** Adresa snimljene slike (prikazuje se zatamnjeno u pozadini). */
  previewUrl: string;
  /** Napredak preuzimanja modela (samo prvi put), 0–100; null dok se ne zna. */
  progress: number | null;
  onCancel: () => void;
}

/** Prikaz dok model traži odjeću na slici. */
export function ProcessingView({ previewUrl, progress, onCancel }: ProcessingViewProps) {
  const downloading = progress !== null && progress < 100;
  return (
    <Page withTabBar={false}>
      <PageHeader title="Slikaj outfit" onBack={onCancel} size="lg" />
      <div className={styles.processing} role="status" aria-live="polite">
        <img src={previewUrl} alt="" />
        <div className={styles.busy}>
          <strong>{downloading ? `Preuzimanje modela… ${progress}%` : 'Prepoznavanje odjeće…'}</strong>
          <span>{downloading ? 'Model se preuzima samo prvi put.' : 'Traje nekoliko sekundi.'}</span>
        </div>
      </div>
    </Page>
  );
}
