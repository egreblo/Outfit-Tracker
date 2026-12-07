import { useRef } from 'react';
import { Icon } from '@/ui/Icon';
import { PhotoViewer } from '@/ui/PhotoViewer';
import styles from './artikl.module.css';

interface PhotoPickerProps {
  /** Adresa trenutne slike (ili null). */
  imageUrl: string | null;
  /** True dok traje obrada (uklanjanje pozadine). */
  processing: boolean;
  /** Napredak preuzimanja ML modela (prvi put), 0–100. */
  progress: number | null;
  onFile: (file: File) => void;
  onRemove: () => void;
  /** Spremanje slike nakon ručnog uređivanja (brisanje pozadine gumicom). Bez toga se slika samo povećava. */
  onEdit?: (image: Blob) => Promise<void> | void;
}

/** Odabir slike: kamera (na mobitelu), galerija ili bez slike. Dodir na sliku otvara je na cijelom ekranu. */
export function PhotoPicker({ imageUrl, processing, progress, onFile, onRemove, onEdit }: PhotoPickerProps) {
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);

  function handle(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) onFile(file);
    event.target.value = ''; // dopusti ponovni odabir iste datoteke
  }

  return (
    <div className={styles.photo}>
      <div className={styles.preview} aria-live="polite">
        {imageUrl ? (
          <PhotoViewer className={styles.previewButton} src={imageUrl} alt="Slika komada" onEdit={onEdit}>
            <img src={imageUrl} alt="" />
          </PhotoViewer>
        ) : (
          <span className="muted">Bez slike</span>
        )}
        {processing && (
          <div className={styles.processing}>
            <div className={styles.spinner} aria-hidden="true" />
            <span>{progress !== null && progress < 100 ? `Preuzimam model… ${progress}%` : 'Uklanjam pozadinu…'}</span>
          </div>
        )}
      </div>
      <div className={styles.photoActions}>
        {/* "capture" na mobitelu otvara kameru, na računalu običan odabir datoteke */}
        <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={handle} />
        <input ref={galleryRef} type="file" accept="image/*" hidden onChange={handle} />
        <button type="button" className={styles.photoButton} onClick={() => cameraRef.current?.click()} disabled={processing}>
          <Icon name="camera" size={18} />
          Slikaj
        </button>
        <button type="button" className={styles.photoButton} onClick={() => galleryRef.current?.click()} disabled={processing}>
          <Icon name="image" size={18} />
          Iz galerije
        </button>
        {imageUrl && (
          <button type="button" className={styles.photoButton} onClick={onRemove} disabled={processing}>
            <Icon name="trash" size={18} />
            Ukloni sliku
          </button>
        )}
      </div>
    </div>
  );
}
