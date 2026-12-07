import { useMemo, useState } from 'react';
import { colorRef, type ColorName, type ColorSample, type GarmentKind } from '@/domain';
import { colorLabel } from '@/i18n/hr';
import { Button } from '@/ui/Button';
import { ColorPicker } from '@/ui/ColorPicker';
import { Icon } from '@/ui/Icon';
import { PhotoViewer } from '@/ui/PhotoViewer';
import { Sheet } from '@/ui/Sheet';
import { suggestName, withColor, type ItemDraft } from '../shared/itemDraft';
import { Stepper } from './Stepper';
import { BrandStep, ConditionStep, FitStep, KindStep, PriceStep } from './WizardSteps';
import { STEP_LABELS, changeKind, priceStepIsEmpty, startDraft, stepsFor, summaryChips, type WizardStep } from './wizard';
import styles from './snimanje.module.css';

interface DetailsWizardProps {
  photoUrl: string;
  /** False kad uklanjanje pozadine nije uspjelo (koristi se izvorna slika). */
  backgroundRemoved: boolean;
  /** Boja prepoznata na slici. */
  color: ColorSample;
  /** Vrsta koja je unaprijed odabrana (procijenjena sa slike ili zadnje dodana). */
  initialKind: GarmentKind;
  /** Vrste koje je model procijenio sa slike, od najvjerojatnije; nude se kao prečac u prvom koraku. */
  suggestedKinds?: GarmentKind[];
  recentBrands: string[];
  saving: boolean;
  error: string | null;
  /** 'next' = spremi i vrati se na kameru (ili na sljedeću sliku), 'edit' = spremi i otvori cijelu formu. */
  onSave: (draft: ItemDraft, after: 'next' | 'edit') => void;
  /**
   * Korisnik je ručno uredio sliku (gumicom obrisao pozadinu). Pozivatelj zamjenjuje sliku (`photoUrl`) i vraća
   * boju prepoznatu na novoj slici. Bez ove funkcije slika se može samo povećati, ne i urediti.
   */
  onPhotoEdited?: (photo: Blob) => Promise<ColorSample>;
  /** Slikanje ponovno. Izostavlja se u skupnom unosu. */
  onRetake?: () => void;
  /** Skupni unos: koliko je slika ostalo nakon ove i kako ovu preskočiti. */
  batch?: { remaining: number; onSkip: () => void };
}

/**
 * Čarobnjak: nakon slikanja vodi kroz kratke korake (vrsta, stanje, fit, marka i veličina, cijena).
 * Svaki je korak preskočiv, a komad se sprema odmah na kraju. Sve što korisnik odabere vidi se u
 * sažetku "Do sada". Komponenta se mora ponovno stvoriti za svaku novu snimku (prop `key`), ali ne i kad se
 * slika samo uredi: tada se mijenja `photoUrl`, a nacrt ostaje.
 * U skupnom unosu (`batch`) se komad može spremiti u bilo kojem koraku, a ovaj se može i preskočiti.
 *
 * Boja se prepozna sa slike, a gumb uz naziv komada omogućuje da se promijeni ručno. Ručno odabrana boja ostaje i
 * nakon uređivanja slike; inače se nakon uređivanja boja ponovno prepozna. Boja uvijek ulazi u nacrt i u naziv komada.
 */
export function DetailsWizard({
  photoUrl,
  backgroundRemoved,
  color,
  initialKind,
  suggestedKinds,
  recentBrands,
  saving,
  error,
  onSave,
  onPhotoEdited,
  onRetake,
  batch,
}: DetailsWizardProps) {
  const [draft, setDraft] = useState<ItemDraft>(() => startDraft(initialKind, color));
  const [stepIndex, setStepIndex] = useState(0);
  const [colorOpen, setColorOpen] = useState(false);
  /** Je li korisnik sam odabrao boju (tada je promjena slike ne mijenja). */
  const [colorChosen, setColorChosen] = useState(false);

  const steps = stepsFor(draft.kind);
  const index = Math.min(stepIndex, steps.length - 1);
  const step: WizardStep = steps[index] ?? 'kind';
  const isLast = index === steps.length - 1;
  const chips = useMemo(() => summaryChips(draft), [draft]);

  const set = <K extends keyof ItemDraft>(key: K, value: ItemDraft[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const next = () => setStepIndex(Math.min(index + 1, steps.length - 1));
  const previous = () => setStepIndex(Math.max(index - 1, 0));

  function pickColor(name: ColorName) {
    setDraft((d) => withColor(d, colorRef(name)));
    setColorChosen(true);
    setColorOpen(false);
  }

  /** Slika je uređena: pozivatelj je zamijenio, a ako boju nije birao korisnik, slijedi boju nove slike. */
  async function handlePhotoEdited(photo: Blob) {
    const detected = await onPhotoEdited?.(photo);
    if (detected && !colorChosen) setDraft((d) => withColor(d, detected));
  }

  return (
    <div className={styles.details}>
      <header className={styles.shotHeader}>
        <PhotoViewer className={styles.thumb} src={photoUrl} alt="Snimljeni komad" onEdit={onPhotoEdited ? handlePhotoEdited : undefined}>
          <img src={photoUrl} alt="" />
        </PhotoViewer>
        <div className={styles.shotText}>
          <div className={styles.shotName}>{suggestName(draft)}</div>
          <button type="button" className={styles.colorButton} aria-label={`Boja: ${colorLabel[draft.colorName]}. Promijeni boju`} onClick={() => setColorOpen(true)}>
            <span className={styles.colorDot} style={{ background: draft.colorHex }} />
            {colorLabel[draft.colorName]}
            <Icon name="edit" size={13} />
          </button>
          {!backgroundRemoved && (
            <div className={styles.shotNote} data-warn="true">
              <Icon name="image" size={14} strokeWidth={2.6} />
              Pozadina nije uklonjena, boja možda nije točna
            </div>
          )}
        </div>
        {batch ? (
          <button type="button" className={styles.skipItem} onClick={batch.onSkip} disabled={saving}>
            Preskoči
          </button>
        ) : (
          <button type="button" className={styles.retake} aria-label="Slikaj ponovno" onClick={onRetake} disabled={saving}>
            <Icon name="camera" size={20} />
          </button>
        )}
      </header>

      <section className={styles.sheet} aria-label="Podaci o komadu">
        <Stepper labels={steps.map((s) => STEP_LABELS[s])} current={index} onGo={setStepIndex} />

        <div className={styles.body}>
          {step === 'kind' && (
            <KindStep kind={draft.kind} colorHex={draft.colorHex} suggestions={suggestedKinds} onPick={(kind) => setDraft((d) => changeKind(d, kind))} />
          )}
          {step === 'condition' && <ConditionStep value={draft.condition} onPick={(value) => set('condition', value)} />}
          {step === 'fit' && <FitStep value={draft.fit} variant={draft.styleVariant} colorHex={draft.colorHex} onPick={(value) => set('fit', value)} />}
          {step === 'brand' && (
            <BrandStep kind={draft.kind} brand={draft.brand} size={draft.size} recent={recentBrands} onBrand={(value) => set('brand', value)} onSize={(value) => set('size', value)} />
          )}
          {step === 'price' && (
            <PriceStep
              price={draft.price}
              purchasedOn={draft.purchasedOn}
              store={draft.store}
              onPrice={(value) => set('price', value)}
              onDate={(value) => set('purchasedOn', value)}
              onStore={(value) => set('store', value)}
            />
          )}

          <div className={styles.summary}>
            <div className={styles.summaryHead}>
              <span className={styles.summaryTitle}>Do sada</span>
              {/* U skupnom unosu "Sve podatke" bi prekinuo niz, pa je tu prečac za spremanje u bilo kojem koraku. */}
              <button type="button" className={styles.summaryLink} disabled={saving} onClick={() => onSave(draft, batch ? 'next' : 'edit')}>
                {batch ? 'Spremi odmah' : 'Sve podatke'}
              </button>
            </div>
            <div className={styles.summaryChips}>
              {chips.map((chip) => (
                <span key={`${chip.tone}-${chip.label}`} className={styles.summaryChip} data-tone={chip.tone}>
                  {chip.label}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className={styles.actions}>
          {error && (
            <p className={styles.saveError} role="alert">
              {error}
            </p>
          )}
          {!isLast && (
            <button type="button" className={styles.skip} onClick={next}>
              Preskoči ovaj korak
            </button>
          )}
          {isLast && priceStepIsEmpty(draft) && (
            <button type="button" className={styles.skip} disabled={saving} onClick={() => onSave(draft, 'next')}>
              Preskoči i spremi
            </button>
          )}
          <div className={styles.navRow}>
            <Button variant="secondary" icon="back" disabled={index === 0 || saving} onClick={previous}>
              Natrag
            </Button>
            {isLast ? (
              <Button disabled={saving} onClick={() => onSave(draft, 'next')}>
                {saving ? 'Spremam…' : batch ? (batch.remaining > 0 ? 'Spremi i sljedeći' : 'Spremi i završi') : 'Spremi i dalje'}
              </Button>
            ) : (
              <Button onClick={next}>
                Dalje
                <Icon name="chevron" size={18} />
              </Button>
            )}
          </div>
        </div>
      </section>

      <Sheet open={colorOpen} onClose={() => setColorOpen(false)} title="Boja komada" subtitle={`Prepoznato sa slike: ${colorLabel[color.name]}`}>
        <ColorPicker value={draft.colorName} onChange={pickColor} showNames label="Boja komada" />
      </Sheet>
    </div>
  );
}
