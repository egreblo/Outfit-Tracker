import { COLOR_NAMES, PALETTE, type ColorName } from '@/domain';
import { colorLabel } from '@/i18n/hr';
import styles from './ColorPicker.module.css';

interface ColorPickerProps {
  value: ColorName;
  onChange: (name: ColorName) => void;
  /** Naziv boje ispod svakog kružića (u ploči s više mjesta); inače je naziv samo za čitače zaslona. */
  showNames?: boolean;
  /** Naslov skupine za čitače zaslona; izostavlja se kad ga već daje okolna skupina (Group). */
  label?: string;
}

/** Odabir boje komada iz palete (kružići u bojama iz domene). Dijele ga cijela forma i čarobnjak za unos. */
export function ColorPicker({ value, onChange, showNames = false, label }: ColorPickerProps) {
  return (
    <div className={`${styles.grid} ${showNames ? styles.named : ''}`} role={label ? 'group' : undefined} aria-label={label}>
      {COLOR_NAMES.map((name) => (
        <button key={name} type="button" className={styles.swatch} aria-label={colorLabel[name]} aria-pressed={value === name} onClick={() => onChange(name)}>
          <span className={styles.ring}>
            <span className={styles.dot} style={{ background: PALETTE[name] }} />
          </span>
          {showNames && <span className={styles.name}>{colorLabel[name]}</span>}
        </button>
      ))}
    </div>
  );
}
