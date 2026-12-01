/**
 * Čista logika čarobnjaka za unos (bez Reacta, pa se lako testira):
 * koji koraci postoje, što je zadano, što se prikazuje u sažetku "Do sada".
 *
 * Novi korak: dodaj ga u WizardStep + STEP_LABELS + stepsFor() ovdje, komponentu koraka
 * u WizardSteps.tsx i jedan `case` u DetailsWizard.tsx.
 */
import { SEASONS, kindHasFit, type ColorSample, type GarmentKind, type Season } from '@/domain';
import { colorLabel, conditionLabel, fitLabel, kindLabel, seasonLabel } from '@/i18n/hr';
import { formatDayShort, formatMoney } from '@/lib/format';
import { applyKind, emptyDraft, parsePriceToCents, type ItemDraft } from '../shared/itemDraft';

/** Koliko komada dnevno korisnik želi dodati (brojač i traka napretka na vrhu). */
export const DAILY_GOAL = 10;

export type WizardStep = 'kind' | 'condition' | 'fit' | 'brand' | 'price';

export const STEP_LABELS: Record<WizardStep, string> = {
  kind: 'Vrsta',
  condition: 'Stanje',
  fit: 'Fit',
  brand: 'Marka i veličina',
  price: 'Cijena',
};

/** Koraci za zadanu vrstu: fit se preskače za obuću i dodatke. */
export function stepsFor(kind: GarmentKind): WizardStep[] {
  return kindHasFit(kind) ? ['kind', 'condition', 'fit', 'brand', 'price'] : ['kind', 'condition', 'brand', 'price'];
}

/** Promjena vrste: zadani izgled i sezone nove vrste, a fit samo ako ima smisla ("regularni" ako nije odabran). */
export function changeKind(draft: ItemDraft, kind: GarmentKind): ItemDraft {
  return { ...applyKind(draft, kind), fit: kindHasFit(kind) ? (draft.fit ?? 'regular') : null };
}

/** Početni nacrt nove slike: zadana vrsta + boja prepoznata na slici. */
export function startDraft(kind: GarmentKind, color: ColorSample): ItemDraft {
  return changeKind({ ...emptyDraft(kind), colorName: color.name, colorHex: color.hex }, kind);
}

const CLOTHING_SIZES = ['XS', 'S', 'M', 'L', 'XL'];
const SHOE_SIZES = ['36', '37', '38', '39', '40', '41', '42', '43', '44', '45'];

/** Brze oznake veličine; za obuću su to brojevi, za ostalo slovne veličine. */
export function sizeOptions(kind: GarmentKind): string[] {
  return kindHasFit(kind) || kind === 'belt' || kind === 'cap' || kind === 'hat' || kind === 'scarf' ? CLOTHING_SIZES : SHOE_SIZES;
}

/** "Proljeće / ljeto"; sve četiri sezone = "Cijela godina"; nijedna = null. */
export function seasonsSummary(seasons: readonly Season[]): string | null {
  if (seasons.length === 0) return null;
  if (SEASONS.every((s) => seasons.includes(s))) return 'Cijela godina';
  const text = SEASONS.filter((s) => seasons.includes(s))
    .map((s) => seasonLabel[s].toLowerCase())
    .join(' / ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export interface SummaryChip {
  label: string;
  /** auto = prepoznato/izvedeno iz slike i vrste; entered = korisnik je odabrao ili upisao. */
  tone: 'auto' | 'entered';
}

/** Oznake u sažetku "Do sada": prvo prepoznato, zatim ono što je korisnik unio. */
export function summaryChips(draft: ItemDraft): SummaryChip[] {
  const chips: SummaryChip[] = [
    { label: colorLabel[draft.colorName], tone: 'auto' },
  ];
  const seasons = seasonsSummary(draft.seasons);
  if (seasons) chips.push({ label: seasons, tone: 'auto' });

  chips.push({ label: kindLabel[draft.kind], tone: 'entered' });
  chips.push({ label: conditionLabel[draft.condition], tone: 'entered' });
  if (draft.fit) chips.push({ label: fitLabel[draft.fit], tone: 'entered' });

  const brand = draft.brand.trim();
  if (brand) chips.push({ label: brand, tone: 'entered' });
  const size = draft.size.trim();
  if (size) chips.push({ label: size, tone: 'entered' });

  const cents = parsePriceToCents(draft.price);
  if (cents !== null) chips.push({ label: formatMoney(cents), tone: 'entered' });
  if (draft.purchasedOn) chips.push({ label: formatDayShort(draft.purchasedOn), tone: 'entered' });
  const store = draft.store.trim();
  if (store) chips.push({ label: store, tone: 'entered' });
  return chips;
}

/** Je li zadnji korak ("Cijena") ostao prazan? Tada ga je moguće preskočiti i odmah spremiti. */
export function priceStepIsEmpty(draft: ItemDraft): boolean {
  return draft.price.trim() === '' && draft.purchasedOn === '' && draft.store.trim() === '';
}
