import { useMemo, useState } from 'react';
import type { ColorSample, GarmentKind } from '@/domain';
import { Button } from '@/ui/Button';
import { Icon } from '@/ui/Icon';
import { suggestName, type ItemDraft } from '../shared/itemDraft';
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
  /** Vrsta koja je unaprijed odabrana (zadnje dodana). */
  initialKind: GarmentKind;
  recentBrands: string[];
  saving: boolean;
  error: string | null;
  /** 'next' = spremi i vrati se na kameru, 'edit' = spremi i otvori cijelu formu. */
  onSave: (draft: ItemDraft, after: 'next' | 'edit') => void;
  onRetake: () => void;
}

/**
 * Čarobnjak: nakon slikanja vodi kroz kratke korake (vrsta, stanje, fit, marka i veličina, cijena).
 * Svaki je korak preskočiv, a komad se sprema odmah na kraju. Sve što korisnik odabere vidi se u
 * sažetku "Do sada". Komponenta se mora ponovno stvoriti za svaku novu sliku (prop `key`).
 */
export function DetailsWizard({ photoUrl, backgroundRemoved, color, initialKind, recentBrands, saving, error, onSave, onRetake }: DetailsWizardProps) {
  const [draft, setDraft] = useState<ItemDraft>(() => startDraft(initialKind, color));
  const [stepIndex, setStepIndex] = useState(0);

  const steps = stepsFor(draft.kind);
  const index = Math.min(stepIndex, steps.length - 1);
  const step: WizardStep = steps[index] ?? 'kind';
  const isLast = index === steps.length - 1;
  const chips = useMemo(() => summaryChips(draft), [draft]);

  const set = <K extends keyof ItemDraft>(key: K, value: ItemDraft[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const next = () => setStepIndex(Math.min(index + 1, steps.length - 1));
  const previous = () => setStepIndex(Math.max(index - 1, 0));

  return (
    <div className={styles.details}>
      <header className={styles.shotHeader}>
        <div className={styles.thumb}>
          <img src={photoUrl} alt="Snimljeni komad" />
        </div>
        <div className={styles.shotText}>
          <div className={styles.shotName}>{suggestName(draft)}</div>
          <div className={styles.shotNote} data-warn={!backgroundRemoved}>
            <Icon name={backgroundRemoved ? 'check' : 'image'} size={14} strokeWidth={2.6} />
            {backgroundRemoved ? 'Boja prepoznata automatski' : 'Pozadina nije uklonjena, boja možda nije točna'}
          </div>
        </div>
        <button type="button" className={styles.retake} aria-label="Slikaj ponovno" onClick={onRetake} disabled={saving}>
          <Icon name="camera" size={20} />
        </button>
      </header>

      <section className={styles.sheet} aria-label="Podaci o komadu">
        <Stepper labels={steps.map((s) => STEP_LABELS[s])} current={index} onGo={setStepIndex} />

        <div className={styles.body}>
          {step === 'kind' && <KindStep kind={draft.kind} colorHex={draft.colorHex} onPick={(kind) => setDraft((d) => changeKind(d, kind))} />}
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
              <button type="button" className={styles.summaryLink} disabled={saving} onClick={() => onSave(draft, 'edit')}>
                Sve podatke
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
                {saving ? 'Spremam…' : 'Spremi i dalje'}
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
    </div>
  );
}
