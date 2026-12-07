/**
 * Sadržaj pojedinih koraka čarobnjaka. Svaki korak je zasebna komponenta koja dobiva samo
 * vrijednosti koje prikazuje i funkcije za promjenu — nacrtom upravlja DetailsWizard.
 */
import { useId, type ReactNode } from 'react';
import {
  CONDITIONS,
  FITS,
  KIND_CATEGORY_IDS,
  KIND_INFO,
  KINDS_BY_CATEGORY,
  categoryOfKind,
  firstKindOf,
  type Condition,
  type Fit,
  type GarmentKind,
  type StyleVariant,
} from '@/domain';
import { conditionLabel, fitLabel, kindCategoryLabel, kindLabel } from '@/i18n/hr';
import { Chip } from '@/ui/Chip';
import { TextField } from '@/ui/Field';
import { Icon, type IconName } from '@/ui/Icon';
import { GarmentPreview } from '@/ui/silhouette/GarmentPreview';
import { parsePriceToCents } from '../shared/itemDraft';
import { sizeOptions } from './wizard';
import styles from './snimanje.module.css';

function StepHeading({ title, hint }: { title: string; hint: string }) {
  return (
    <div>
      <h2 className={styles.stepTitle}>{title}</h2>
      <p className={styles.stepHint}>{hint}</p>
    </div>
  );
}

interface OptionTileProps {
  selected: boolean;
  label: string;
  caption?: string;
  compact?: boolean;
  onClick: () => void;
  children: ReactNode;
}

/** Velika pločica za odabir jedne vrijednosti (kvačica u kutu kad je odabrana). */
function OptionTile({ selected, label, caption, compact = false, onClick, children }: OptionTileProps) {
  return (
    <button type="button" className={styles.tile} data-compact={compact} aria-pressed={selected} onClick={onClick}>
      {selected && (
        <span className={styles.tick}>
          <Icon name="check" size={12} strokeWidth={3.2} />
        </span>
      )}
      {children}
      <span className={styles.tileLabel}>{label}</span>
      {caption && <span className={styles.tileCaption}>{caption}</span>}
    </button>
  );
}

/* --- 1. Vrsta ------------------------------------------------------------------ */

interface KindStepProps {
  kind: GarmentKind;
  colorHex: string;
  /** Vrste koje je model procijenio sa slike, od najvjerojatnije (prazno ili izostavljeno = bez procjene). */
  suggestions?: GarmentKind[];
  onPick: (kind: GarmentKind) => void;
}

export function KindStep({ kind, colorHex, suggestions = [], onPick }: KindStepProps) {
  const category = categoryOfKind(kind);
  const estimated = suggestions.length > 0;
  return (
    <>
      <StepHeading title="Što je ovaj komad?" hint={estimated ? 'Vrsta je procijenjena sa slike. Ispravi ako nije točna.' : 'Zadana je vrsta zadnjeg dodanog komada.'} />
      {estimated && (
        <div className={styles.recents} role="group" aria-label="Procjena vrste">
          <span className={styles.recentsLabel}>Procjena</span>
          {suggestions.map((suggestion) => (
            <Chip key={suggestion} selected={kind === suggestion} onClick={() => onPick(suggestion)}>
              {kindLabel[suggestion]}
            </Chip>
          ))}
        </div>
      )}
      <div className={styles.chips} role="group" aria-label="Kategorija">
        {KIND_CATEGORY_IDS.map((id) => (
          <Chip key={id} selected={category === id} onClick={() => onPick(firstKindOf(id))}>
            {kindCategoryLabel[id]}
          </Chip>
        ))}
      </div>
      <div className={styles.tiles} role="group" aria-label="Vrsta">
        {KINDS_BY_CATEGORY[category].map((k) => (
          <OptionTile key={k} compact selected={kind === k} label={kindLabel[k]} onClick={() => onPick(k)}>
            <GarmentPreview variant={KIND_INFO[k].styleVariants[0] as StyleVariant} colorHex={colorHex} size={56} />
          </OptionTile>
        ))}
      </div>
    </>
  );
}

/* --- 2. Stanje ----------------------------------------------------------------- */

const CONDITION_TILES: Record<Condition, { icon: IconName; caption: string }> = {
  new: { icon: 'tag', caption: 'Kupljeno novo' },
  used: { icon: 'swap', caption: 'Second hand' },
  gift: { icon: 'gift', caption: 'Dobiveno' },
};

export function ConditionStep({ value, onPick }: { value: Condition; onPick: (value: Condition) => void }) {
  return (
    <>
      <StepHeading title="Je li komad nov?" hint="Dodirni jedno. Možeš i preskočiti." />
      <div className={styles.tiles} role="group" aria-label="Stanje">
        {CONDITIONS.map((condition) => (
          <OptionTile key={condition} selected={value === condition} label={conditionLabel[condition]} caption={CONDITION_TILES[condition].caption} onClick={() => onPick(condition)}>
            <span className={styles.tileIcon}>
              <Icon name={CONDITION_TILES[condition].icon} size={28} strokeWidth={1.8} />
            </span>
          </OptionTile>
        ))}
      </div>
    </>
  );
}

/* --- 3. Fit -------------------------------------------------------------------- */

const FIT_TILES: Record<Fit, { scale: number; caption: string }> = {
  slim: { scale: 0.8, caption: 'Pripijeno' },
  regular: { scale: 1, caption: 'Prilagođeno' },
  oversized: { scale: 1.25, caption: 'Široko' },
};

interface FitStepProps {
  value: Fit | null;
  variant: StyleVariant;
  colorHex: string;
  onPick: (value: Fit | null) => void;
}

/** Fit se prikazuje istim oblikom komada, razvučenim po širini (uski < regularni < oversized). */
export function FitStep({ value, variant, colorHex, onPick }: FitStepProps) {
  return (
    <>
      <StepHeading title="Kakav je fit?" hint="Dodirni onaj koji je najbliži. Možeš i preskočiti." />
      <div className={styles.tiles} role="group" aria-label="Fit">
        {FITS.map((fit) => (
          <OptionTile key={fit} selected={value === fit} label={fitLabel[fit]} caption={FIT_TILES[fit].caption} onClick={() => onPick(value === fit ? null : fit)}>
            <span className={styles.fitArt} style={{ transform: `scaleX(${FIT_TILES[fit].scale})` }}>
              <GarmentPreview variant={variant} colorHex={colorHex} size={64} />
            </span>
          </OptionTile>
        ))}
      </div>
    </>
  );
}

/* --- 4. Marka i veličina ------------------------------------------------------- */

interface BrandStepProps {
  kind: GarmentKind;
  brand: string;
  size: string;
  /** Marke koje je korisnik nedavno unosio. */
  recent: string[];
  onBrand: (value: string) => void;
  onSize: (value: string) => void;
}

export function BrandStep({ kind, brand, size, recent, onBrand, onSize }: BrandStepProps) {
  const brandId = useId();
  const sizes = sizeOptions(kind);
  const current = brand.trim().toLowerCase();
  return (
    <>
      <StepHeading title="Marka i veličina" hint="Oboje nije obavezno." />
      <div className={styles.fieldGroup}>
        <label htmlFor={brandId} className="label">
          Marka
        </label>
        <div className={styles.search}>
          <Icon name="search" size={18} />
          <input id={brandId} className={styles.searchInput} type="text" autoComplete="off" placeholder="Upiši ili odaberi ispod" value={brand} onChange={(e) => onBrand(e.target.value)} />
        </div>
        {recent.length > 0 && (
          <div className={styles.recents}>
            <span className={styles.recentsLabel}>Nedavno</span>
            {recent.map((name) => {
              const selected = current === name.toLowerCase();
              return (
                <Chip key={name} selected={selected} onClick={() => onBrand(selected ? '' : name)}>
                  {name}
                </Chip>
              );
            })}
          </div>
        )}
      </div>
      <div className={styles.fieldGroup} role="group" aria-label="Veličina">
        <div className="label">Veličina</div>
        <div className={styles.chips}>
          {sizes.map((option) => (
            <Chip key={option} selected={size === option} onClick={() => onSize(size === option ? '' : option)}>
              {option}
            </Chip>
          ))}
        </div>
        <input className={styles.inlineInput} aria-label="Druga veličina" placeholder="ili upiši (npr. 38)" value={sizes.includes(size) ? '' : size} onChange={(e) => onSize(e.target.value)} />
      </div>
    </>
  );
}

/* --- 5. Cijena ----------------------------------------------------------------- */

interface PriceStepProps {
  price: string;
  purchasedOn: string;
  store: string;
  onPrice: (value: string) => void;
  onDate: (value: string) => void;
  onStore: (value: string) => void;
}

export function PriceStep({ price, purchasedOn, store, onPrice, onDate, onStore }: PriceStepProps) {
  const invalid = price.trim() !== '' && parsePriceToCents(price) === null;
  return (
    <>
      <StepHeading title="Koliko je koštalo?" hint="Služi za izračun cijene po nošenju." />
      <div className={styles.money}>
        <span className={styles.euro} aria-hidden="true">
          €
        </span>
        <input
          className={styles.moneyInput}
          type="text"
          inputMode="decimal"
          aria-label="Cijena u eurima"
          aria-invalid={invalid}
          placeholder="0,00"
          value={price}
          onChange={(e) => onPrice(e.target.value)}
        />
      </div>
      {invalid && (
        <p className={styles.fieldError} role="alert">
          Cijena nije prepoznata. Upiši broj, npr. 19,90.
        </p>
      )}
      <div className={styles.twoCols}>
        <TextField label="Datum kupnje" type="date" value={purchasedOn} onChange={(e) => onDate(e.target.value)} />
        <TextField label="Trgovina" placeholder="Nije obavezno" value={store} onChange={(e) => onStore(e.target.value)} />
      </div>
    </>
  );
}
