import type { Item } from '@/domain';
import { formatDays } from '@/lib/format';
import { GarmentIcon } from '@/ui/GarmentIcon';
import { Icon } from '@/ui/Icon';
import styles from './generator.module.css';

interface ReelProps {
  label: string;
  current: Item;
  prev?: Item;
  next?: Item;
  locked: boolean;
  /** Dana bez nošenja, ako je komad "zaboravljen". */
  idleDays?: number;
  onPick: (item: Item) => void;
  onToggleLock: () => void;
}

function tileInk(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const luminance = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return luminance > 0.62 ? '#3A4741' : '#F1EEE6';
}

/** Jedan "kolut": prethodni | trenutni | sljedeći komad + zaključavanje. Dodir susjeda ga odabire. */
export function Reel({ label, current, prev, next, locked, idleDays, onPick, onToggleLock }: ReelProps) {
  return (
    <div className={styles.row}>
      <div className={styles.rowText}>
        <span className={styles.slotLabel}>{label}</span>
        <span className={styles.itemName}>{current.name}</span>
        {idleDays !== undefined && <span className={styles.idle} title="Dugo nenošeno">{formatDays(idleDays)}</span>}
      </div>

      {prev ? (
        <button type="button" className={`${styles.peek}`} style={{ background: prev.color.hex, color: tileInk(prev.color.hex) }} aria-label={`Odaberi: ${prev.name}`} onClick={() => onPick(prev)}>
          <GarmentIcon kind={prev.kind} size={20} />
        </button>
      ) : (
        <span />
      )}

      <div className={styles.current} style={{ background: current.color.hex, color: tileInk(current.color.hex) }}>
        <GarmentIcon kind={current.kind} size={32} />
      </div>

      {next ? (
        <button type="button" className={`${styles.peek}`} style={{ background: next.color.hex, color: tileInk(next.color.hex) }} aria-label={`Odaberi: ${next.name}`} onClick={() => onPick(next)}>
          <GarmentIcon kind={next.kind} size={20} />
        </button>
      ) : (
        <span />
      )}

      <button type="button" aria-pressed={locked} aria-label={locked ? `${label} je zaključan` : `Zaključaj: ${label}`} className={styles.lock} onClick={onToggleLock}>
        <Icon name={locked ? 'lock' : 'unlock'} size={20} />
      </button>
    </div>
  );
}
