/**
 * Katalog vrsta odjeće: kojoj zoni/sloju vrsta pripada, koliko grije i koji su
 * joj vektorski izgledi dostupni. Jedino mjesto s tim znanjem.
 */
import type { Item } from './types';
import { KIND_CATEGORY_IDS } from './vocabulary';
import type { GarmentKind, KindCategoryId, Layer, Season, StyleVariant, TempBand, Zone } from './vocabulary';

export interface KindInfo {
  zone: Zone;
  /** Samo za zonu "body". */
  layer: Layer | null;
  /** Dostupni izgledi na silueti; prvi je zadani. */
  styleVariants: readonly StyleVariant[];
  /** Za koje je temperature vrsta tipično prikladna. */
  tempBands: readonly TempBand[];
  waterproof?: boolean;
}

export const KIND_INFO: Record<GarmentKind, KindInfo> = {
  cap: { zone: 'head', layer: null, styleVariants: ['cap'], tempBands: ['warm', 'hot', 'cool'] },
  hat: { zone: 'head', layer: null, styleVariants: ['hat'], tempBands: ['cold', 'cool'] },
  scarf: { zone: 'neck', layer: null, styleVariants: ['scarf'], tempBands: ['cold', 'cool'] },

  undershirt: { zone: 'body', layer: 'under', styleVariants: ['tank', 'tee-short'], tempBands: ['cold', 'cool', 'warm'] },
  tshirt: { zone: 'body', layer: 'base', styleVariants: ['tee-short', 'tee-long', 'tank'], tempBands: ['warm', 'hot', 'cool'] },
  shirt: { zone: 'body', layer: 'base', styleVariants: ['shirt'], tempBands: ['cool', 'warm', 'hot'] },
  sweater: { zone: 'body', layer: 'mid', styleVariants: ['sweater'], tempBands: ['cold', 'cool'] },
  hoodie: { zone: 'body', layer: 'mid', styleVariants: ['hoodie'], tempBands: ['cold', 'cool'] },
  vest: { zone: 'body', layer: 'mid', styleVariants: ['vest'], tempBands: ['cold', 'cool'] },
  jacket: { zone: 'body', layer: 'outer', styleVariants: ['jacket'], tempBands: ['cold', 'cool'] },
  coat: { zone: 'body', layer: 'outer', styleVariants: ['coat'], tempBands: ['cold'] },
  dress: { zone: 'body', layer: 'base', styleVariants: ['dress'], tempBands: ['warm', 'hot', 'cool'] },

  belt: { zone: 'waist', layer: null, styleVariants: ['belt'], tempBands: ['cold', 'cool', 'warm', 'hot'] },

  trousers: { zone: 'legs', layer: null, styleVariants: ['pants-straight'], tempBands: ['cold', 'cool', 'warm'] },
  jeans: { zone: 'legs', layer: null, styleVariants: ['pants-straight'], tempBands: ['cold', 'cool', 'warm'] },
  shorts: { zone: 'legs', layer: null, styleVariants: ['shorts'], tempBands: ['warm', 'hot'] },
  skirt: { zone: 'legs', layer: null, styleVariants: ['skirt'], tempBands: ['warm', 'hot', 'cool'] },

  sneakers: { zone: 'feet', layer: null, styleVariants: ['sneakers'], tempBands: ['cool', 'warm', 'hot'] },
  boots: { zone: 'feet', layer: null, styleVariants: ['boots'], tempBands: ['cold', 'cool'], waterproof: true },
  shoes: { zone: 'feet', layer: null, styleVariants: ['shoes'], tempBands: ['cool', 'warm', 'hot'] },
};

/** Vrste grupirane po zoni (za izbornike u formi). */
export function kindsInZone(zone: Zone): GarmentKind[] {
  return (Object.keys(KIND_INFO) as GarmentKind[]).filter((k) => KIND_INFO[k].zone === zone);
}

/**
 * Vrste po kategorijama, redoslijedom prikaza (prva je zadana vrsta kategorije).
 * Svaka vrsta mora biti u točno jednoj kategoriji — to provjerava catalog.test.ts.
 */
export const KINDS_BY_CATEGORY: Record<KindCategoryId, readonly GarmentKind[]> = {
  top: ['tshirt', 'shirt', 'undershirt', 'sweater', 'hoodie', 'vest'],
  outer: ['jacket', 'coat'],
  dress: ['dress'],
  bottom: ['jeans', 'trousers', 'shorts', 'skirt'],
  shoes: ['sneakers', 'boots', 'shoes'],
  accessory: ['scarf', 'cap', 'hat', 'belt'],
};

export function categoryOfKind(kind: GarmentKind): KindCategoryId {
  return KIND_CATEGORY_IDS.find((id) => KINDS_BY_CATEGORY[id].includes(kind)) ?? 'top';
}

/** Zadana vrsta kategorije (kad korisnik odabere samo kategoriju). */
export function firstKindOf(category: KindCategoryId): GarmentKind {
  return KINDS_BY_CATEGORY[category][0] as GarmentKind;
}

/** Fit (uski / regularni / oversized) ima smisla samo za odjeću na tijelu i nogama. */
export function kindHasFit(kind: GarmentKind): boolean {
  const { zone } = KIND_INFO[kind];
  return zone === 'body' || zone === 'legs';
}

/** Odjeća koja pokriva i noge (haljina) — tada zona "legs" nije potrebna. */
export function coversLegs(kind: GarmentKind): boolean {
  return kind === 'dress';
}

/** Sezone koje najčešće odgovaraju zadanim temperaturnim razredima. */
export function seasonsFromBands(bands: readonly TempBand[]): Season[] {
  const result = new Set<Season>();
  if (bands.includes('cold')) result.add('winter');
  if (bands.includes('cold') || bands.includes('cool')) {
    result.add('autumn');
    result.add('spring');
  }
  if (bands.includes('warm')) {
    result.add('spring');
    result.add('summer');
  }
  if (bands.includes('hot')) result.add('summer');
  return (['spring', 'summer', 'autumn', 'winter'] as const).filter((s) => result.has(s));
}

/** Razumne početne vrijednosti kad korisnik odabere vrstu (može ih ispraviti). */
export function defaultsForKind(
  kind: GarmentKind,
): Pick<Item, 'zone' | 'layer' | 'styleVariant' | 'tempBands' | 'seasons' | 'waterproof'> {
  const info = KIND_INFO[kind];
  return {
    zone: info.zone,
    layer: info.layer,
    styleVariant: info.styleVariants[0] as StyleVariant,
    tempBands: [...info.tempBands],
    seasons: seasonsFromBands(info.tempBands),
    waterproof: info.waterproof ?? false,
  };
}
