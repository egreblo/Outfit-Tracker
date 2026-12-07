import { useRef, type ChangeEvent } from 'react';
import { formatPhotos } from '@/lib/format';
import { Icon } from '@/ui/Icon';
import type { BatchEntry } from './batch';
import { takePickedFiles } from './pickedFiles';
import styles from './batch.module.css';

interface BatchReviewProps {
  entries: readonly BatchEntry[];
  /** Dodaj još slika iz galerije. */
  onAdd: (files: File[]) => void;
  onRemove: (id: number) => void;
  /** "Obradi slike": uklanja pozadinu i procjenjuje vrstu svima. */
  onStart: () => void;
}

/** Pregled odabranih slika prije obrade: sličice, uklanjanje pojedinih slika i dodavanje novih. */
export function BatchReview({ entries, onAdd, onRemove, onStart }: BatchReviewProps) {
  const pickerRef = useRef<HTMLInputElement>(null);

  function fromPicker(event: ChangeEvent<HTMLInputElement>) {
    const files = takePickedFiles(event);
    if (files.length > 0) onAdd(files);
  }

  return (
    <div className={styles.review}>
      <div className={styles.head}>
        <h2 className={styles.title}>Odabrano: {formatPhotos(entries.length)}</h2>
        <p className={styles.hint}>Ukloni slike koje ne trebaju. Svima se zatim uklanja pozadina i procjenjuje vrsta, a podaci se upisuju jedan po jedan.</p>
      </div>

      <div className={styles.scroll}>
        <ul className={styles.grid} aria-label="Odabrane slike">
          {entries.map((entry, index) => (
            <li key={entry.id} className={styles.cell}>
              {entry.thumbUrl ? (
                <img src={entry.thumbUrl} alt={`Slika ${index + 1}`} />
              ) : (
                <span className={styles.cellEmpty}>
                  <Icon name="image" size={24} />
                </span>
              )}
              <button type="button" className={styles.remove} aria-label={`Ukloni sliku ${index + 1}`} onClick={() => onRemove(entry.id)}>
                <span>
                  <Icon name="close" size={14} strokeWidth={3} />
                </span>
              </button>
            </li>
          ))}
          <li>
            <button type="button" className={styles.add} onClick={() => pickerRef.current?.click()}>
              <Icon name="plus" size={22} />
              Dodaj još
            </button>
          </li>
        </ul>
      </div>

      <div className={styles.actions}>
        <p className={styles.note}>Prvi put se preuzimaju modeli (do 90 MB), pa je bolje biti na Wi-Fi mreži.</p>
        <button type="button" className={styles.cta} onClick={onStart}>
          Obradi slike ({entries.length})
        </button>
      </div>

      <input ref={pickerRef} type="file" accept="image/*" multiple hidden onChange={fromPicker} />
    </div>
  );
}
