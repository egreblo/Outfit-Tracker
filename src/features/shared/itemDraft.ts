/**
 * Nacrt predmeta (sve su vrijednosti tekst/oznake, kako ih unosi korisnik) i pretvorba
 * u NewItem koji sprema domena. Čista logika — lako se testira.
 * Dijele ga cijela forma (features/artikl) i čarobnjak za unos (features/snimanje).
 */
import { colorLabel, kindLabel } from '@/i18n/hr';
import {
  KIND_INFO,
  PALETTE,
  defaultsForKind,
  type ColorName,
  type ColorRef,
  type Condition,
  type Fit,
  type GarmentKind,
  type Item,
  type NewItem,
  type Season,
  type StyleVariant,
  type TempBand,
} from '@/domain';

export interface ItemDraft {
  name: string;
  kind: GarmentKind;
  styleVariant: StyleVariant;
  colorName: ColorName;
  colorHex: string;
  seasons: Season[];
  tempBands: TempBand[];
  waterproof: boolean;
  fit: Fit | null;
  size: string;
  brand: string;
  material: string;
  condition: Condition;
  /** Cijena kako je upisana, npr. "20,50". */
  price: string;
  purchasedOn: string;
  store: string;
  notes: string;
  photoKey: string | null;
}

export function emptyDraft(kind: GarmentKind = 'tshirt'): ItemDraft {
  const d = defaultsForKind(kind);
  return {
    name: '',
    kind,
    styleVariant: d.styleVariant,
    colorName: 'white',
    colorHex: PALETTE.white,
    seasons: d.seasons,
    tempBands: d.tempBands,
    waterproof: d.waterproof,
    fit: null,
    size: '',
    brand: '',
    material: '',
    condition: 'new',
    price: '',
    purchasedOn: '',
    store: '',
    notes: '',
    photoKey: null,
  };
}

export function draftFromItem(item: Item): ItemDraft {
  return {
    name: item.name,
    kind: item.kind,
    styleVariant: item.styleVariant,
    colorName: item.color.name,
    colorHex: item.color.hex,
    seasons: item.seasons,
    tempBands: item.tempBands,
    waterproof: item.waterproof,
    fit: item.fit,
    size: item.size ?? '',
    brand: item.brand ?? '',
    material: item.material ?? '',
    condition: item.condition,
    price: centsToInput(item.priceCents),
    purchasedOn: item.purchasedOn ?? '',
    store: item.store ?? '',
    notes: item.notes ?? '',
    photoKey: item.photoKey,
  };
}

/** Promjena vrste ažurira i izgled, sezone i temperature na zadane za tu vrstu. */
export function applyKind(draft: ItemDraft, kind: GarmentKind): ItemDraft {
  const d = defaultsForKind(kind);
  return { ...draft, kind, styleVariant: d.styleVariant, seasons: d.seasons, tempBands: d.tempBands, waterproof: d.waterproof };
}

/** Boja komada: oznaka i nijansa (nijansa prepoznata sa slike ili iz palete, vidi colorRef). */
export function withColor(draft: ItemDraft, color: ColorRef): ItemDraft {
  return { ...draft, colorName: color.name, colorHex: color.hex };
}

/** "20", "20,5", "20.50", "€ 20" -> cente; neispravan unos -> null. */
export function parsePriceToCents(text: string): number | null {
  const cleaned = text.replace(/[^\d,.]/g, '').replace(',', '.');
  if (!cleaned) return null;
  const value = Number.parseFloat(cleaned);
  return Number.isFinite(value) && value >= 0 ? Math.round(value * 100) : null;
}

export function centsToInput(cents: number | null): string {
  return cents === null ? '' : (cents / 100).toFixed(2).replace('.', ',');
}

const emptyToNull = (text: string): string | null => (text.trim() === '' ? null : text.trim());

/** Naziv kad ga korisnik ne upiše: "Košulja (svijetloplava)". */
export function suggestName(draft: Pick<ItemDraft, 'kind' | 'colorName'>): string {
  return `${kindLabel[draft.kind]} (${colorLabel[draft.colorName].toLowerCase()})`;
}

/** Nacrt -> podaci za spremanje. `fallbackName` se koristi ako korisnik nije upisao naziv. */
export function draftToNewItem(draft: ItemDraft, fallbackName: string): NewItem {
  const info = KIND_INFO[draft.kind];
  return {
    name: draft.name.trim() || fallbackName,
    kind: draft.kind,
    zone: info.zone,
    layer: info.layer,
    styleVariant: draft.styleVariant,
    color: { name: draft.colorName, hex: draft.colorHex },
    seasons: draft.seasons,
    tempBands: draft.tempBands,
    waterproof: draft.waterproof,
    fit: draft.fit,
    size: emptyToNull(draft.size),
    brand: emptyToNull(draft.brand),
    material: emptyToNull(draft.material),
    condition: draft.condition,
    priceCents: parsePriceToCents(draft.price),
    purchasedOn: emptyToNull(draft.purchasedOn),
    store: emptyToNull(draft.store),
    notes: emptyToNull(draft.notes),
    photoKey: draft.photoKey,
  };
}
