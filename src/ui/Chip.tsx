import type { ReactNode } from 'react';
import { Icon, type IconName } from './Icon';
import styles from './Chip.module.css';

interface ChipProps {
  selected?: boolean;
  onClick?: () => void;
  icon?: IconName;
  children: ReactNode;
  /** "soft" = svijetlozelena poveznica-oznaka (npr. savjeti za vrijeme). */
  tone?: 'default' | 'soft' | 'info';
  disabled?: boolean;
}

/** Oznaka koja se može odabrati (aria-pressed). Za jednostruki i višestruki odabir. */
export function Chip({ selected = false, onClick, icon, children, tone = 'default', disabled }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      disabled={disabled}
      onClick={onClick}
      className={[styles.chip, selected ? styles.selected : '', tone !== 'default' ? styles[tone] : ''].join(' ')}
    >
      {icon && <Icon name={icon} size={16} />}
      {children}
    </button>
  );
}

/** Nepomična oznaka (bez klika), npr. "Hladno". */
export function Pill({ children, tone = 'info' }: { children: ReactNode; tone?: 'info' | 'warn' | 'brand' }) {
  return <span className={[styles.pill, styles[`pill_${tone}`]].join(' ')}>{children}</span>;
}
