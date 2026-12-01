import { Link } from 'react-router-dom';
import { hexToRgb, type GarmentKind } from '@/domain';
import { GarmentIcon } from './GarmentIcon';
import styles from './ItemTile.module.css';

interface ItemTileProps {
  name: string;
  /** Mali tekst ispod naziva, npr. "14× nošeno". */
  caption?: string;
  captionTone?: 'normal' | 'warn';
  kind: GarmentKind;
  colorHex: string;
  /** Slika komada (izrez). Ako je nema, prikazuje se ilustracija u boji komada. */
  imageUrl?: string | null;
  badge?: string;
  badgeTone?: 'warn' | 'neutral';
  /** Visina pločice u px. */
  height?: number;
  to?: string;
}

/** Tamna ili svijetla boja ikone, ovisno o pozadini (da uvijek bude čitljiva). */
export function inkOn(hex: string): string {
  const [r, g, b] = hexToRgb(hex);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62 ? '#3A4741' : '#F1EEE6';
}

export function ItemTile({ name, caption, captionTone = 'normal', kind, colorHex, imageUrl, badge, badgeTone = 'neutral', height = 96, to }: ItemTileProps) {
  const content = (
    <>
      <div className={styles.visual} style={{ height, background: imageUrl ? '#edebe4' : colorHex, color: inkOn(colorHex) }}>
        {imageUrl ? <img src={imageUrl} alt="" className={styles.image} /> : <GarmentIcon kind={kind} />}
        {badge && <span className={`${styles.badge} ${badgeTone === 'warn' ? styles.warn : ''}`}>{badge}</span>}
      </div>
      <span className={styles.name}>{name}</span>
      {caption && <span className={`${styles.caption} ${captionTone === 'warn' ? styles.captionWarn : ''}`}>{caption}</span>}
    </>
  );
  return to ? (
    <Link to={to} className={styles.tile}>
      {content}
    </Link>
  ) : (
    <div className={styles.tile}>{content}</div>
  );
}
