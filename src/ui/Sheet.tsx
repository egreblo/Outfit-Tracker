import { useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { Icon } from './Icon';
import styles from './Sheet.module.css';

interface SheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
}

/** Povlačenje prema dolje za koliko piksela zatvara ploču. */
const CLOSE_DRAG_PX = 90;

/**
 * Ploča koja se izdiže od dna do pola ekrana. Zatvara se dodirom pozadine,
 * gumbom X ili povlačenjem prema dolje (swipe).
 */
export function Sheet({ open, onClose, title, subtitle, children }: SheetProps) {
  const [dragY, setDragY] = useState(0);
  const [dragging, setDragging] = useState(false);
  const startY = useRef(0);

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    startY.current = event.clientY;
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
  }
  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (dragging) setDragY(Math.max(0, event.clientY - startY.current));
  }
  function onPointerUp() {
    if (!dragging) return;
    const shouldClose = dragY > CLOSE_DRAG_PX;
    setDragging(false);
    setDragY(0);
    if (shouldClose) onClose();
  }

  return (
    <div className={`${styles.overlay} ${open ? styles.open : ''}`} aria-hidden={!open}>
      <button type="button" aria-label="Zatvori" className={styles.backdrop} style={{ opacity: open ? Math.max(0, 1 - dragY / 400) : 0 }} onClick={onClose} tabIndex={open ? 0 : -1} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={styles.sheet}
        style={{ transform: open ? `translateY(${dragY}px)` : 'translateY(100%)', transition: dragging ? 'none' : undefined }}
      >
        <div className={styles.header} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}>
          <div className={styles.grip} />
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <div className="stack" style={{ '--gap': '2px' } as React.CSSProperties}>
              <span className="title-md">{title}</span>
              {subtitle && <span className="muted" style={{ fontSize: 12 }}>{subtitle}</span>}
            </div>
            <button type="button" aria-label="Zatvori" className={styles.close} onClick={onClose} tabIndex={open ? 0 : -1}>
              <Icon name="close" />
            </button>
          </div>
        </div>
        <div className={styles.body}>{children}</div>
      </div>
    </div>
  );
}
