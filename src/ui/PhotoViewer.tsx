/**
 * Slika komada koja se dodirom otvara na cijelom ekranu. Ako je zadano `onEdit`, veliki prikaz nudi i
 * uređivanje slike (brisanje pozadine gumicom, vidi ImageEraser).
 *
 * Komponenta je sama pokretač: `children` je sličica (obično <img>) koja postaje dodirna površina.
 */
import { useCallback, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from './Icon';
import { ImageEraser } from './ImageEraser';
import { useOverlay } from './useOverlay';
import styles from './PhotoViewer.module.css';

interface PhotoViewerProps {
  /** Adresa slike. */
  src: string;
  /** Opis slike za čitače zaslona. */
  alt: string;
  /** Klasa dodirne površine (okvir sličice: veličina, zaobljenost, pozadina). */
  className?: string;
  /** Spremanje uređene slike. Dok nije zadano, pregled ne nudi uređivanje. Greška se prikazuje u uređivaču. */
  onEdit?: (image: Blob) => Promise<void> | void;
  /** Sličica koja se prikazuje i dodiruje. */
  children: ReactNode;
}

type Mode = 'closed' | 'view' | 'edit';

export function PhotoViewer({ src, alt, className = '', onEdit, children }: PhotoViewerProps) {
  const [mode, setMode] = useState<Mode>('closed');
  const close = useCallback(() => setMode('closed'), []);

  async function handleSave(image: Blob) {
    await onEdit?.(image);
    setMode('closed');
  }

  return (
    <>
      <button type="button" className={`${styles.trigger} ${className}`} aria-label={`${alt}. Otvori povećano`} onClick={() => setMode('view')}>
        {children}
        <span className={styles.badge} aria-hidden="true">
          <Icon name="expand" size={12} strokeWidth={2.4} />
        </span>
      </button>
      {mode === 'view' && <Viewer src={src} alt={alt} onClose={close} onEdit={onEdit ? () => setMode('edit') : undefined} />}
      {mode === 'edit' && <ImageEraser src={src} onSave={handleSave} onCancel={() => setMode('view')} />}
    </>
  );
}

interface ViewerProps {
  src: string;
  alt: string;
  onClose: () => void;
  onEdit?: () => void;
}

function Viewer({ src, alt, onClose, onEdit }: ViewerProps) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useOverlay({ onEscape: onClose, focusRef: closeRef });

  return createPortal(
    <div className={styles.overlay} role="dialog" aria-modal="true" aria-label="Pregled slike">
      {/* Dodir bilo gdje (i na slici) zatvara pregled. */}
      <button type="button" className={styles.scrim} aria-label="Zatvori pregled" tabIndex={-1} onClick={onClose} />
      <div className={styles.bar}>
        <button ref={closeRef} type="button" className={styles.close} aria-label="Zatvori" onClick={onClose}>
          <Icon name="close" size={22} />
        </button>
      </div>
      <div className={styles.frame}>
        <img className={styles.image} src={src} alt={alt} />
      </div>
      <div className={styles.footer}>
        {onEdit && (
          <button type="button" className={styles.edit} onClick={onEdit}>
            <Icon name="eraser" size={20} />
            Uredi sliku
          </button>
        )}
      </div>
    </div>,
    document.body,
  );
}
