/**
 * Rječnik aplikacije: sve dopuštene vrijednosti na jednom mjestu.
 *
 * Dodaješ novu vrstu odjeće, boju ili sezonu? Počni ovdje. TypeScript će te zatim
 * natjerati da dodaš i sve što nedostaje (npr. hrvatski naziv u src/i18n/hr.ts).
 */

/** Zone tijela — odgovaraju zonama na silueti (od glave do pete). */
export const ZONES = ['head', 'neck', 'body', 'waist', 'legs', 'feet'] as const;
export type Zone = (typeof ZONES)[number];

/** Slojevi na tijelu (zona "body"): od najbližeg koži prema van. */
export const LAYERS = ['under', 'base', 'mid', 'outer'] as const;
export type Layer = (typeof LAYERS)[number];

export const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const;
export type Season = (typeof SEASONS)[number];

/** Temperaturni razredi (prema osjetu): do 8°, 8–16°, 16–24°, 24°+. */
export const TEMP_BANDS = ['cold', 'cool', 'warm', 'hot'] as const;
export type TempBand = (typeof TEMP_BANDS)[number];

export const FITS = ['slim', 'regular', 'oversized'] as const;
export type Fit = (typeof FITS)[number];

export const CONDITIONS = ['new', 'used', 'gift'] as const;
export type Condition = (typeof CONDITIONS)[number];

export const GENDERS = ['female', 'male'] as const;
export type Gender = (typeof GENDERS)[number];

export const WEAR_SOURCES = ['photo', 'manual', 'generator'] as const;
export type WearSource = (typeof WEAR_SOURCES)[number];

export const ARCHIVE_REASONS = ['donated', 'sold', 'discarded', 'lost'] as const;
export type ArchiveReason = (typeof ARCHIVE_REASONS)[number];

export const COLOR_NAMES = [
  'white',
  'black',
  'gray',
  'beige',
  'brown',
  'red',
  'pink',
  'yellow',
  'green',
  'lightblue',
  'blue',
  'purple',
] as const;
export type ColorName = (typeof COLOR_NAMES)[number];

/** Vrste odjeće. Svaka vrsta pripada jednoj zoni (vidi catalog.ts). */
export const GARMENT_KINDS = [
  'cap',
  'hat',
  'scarf',
  'undershirt',
  'tshirt',
  'shirt',
  'sweater',
  'hoodie',
  'vest',
  'jacket',
  'coat',
  'dress',
  'belt',
  'trousers',
  'jeans',
  'shorts',
  'skirt',
  'sneakers',
  'boots',
  'shoes',
] as const;
export type GarmentKind = (typeof GARMENT_KINDS)[number];

/** Kategorije za dvorazinski izbor vrste (kategorija → vrsta); raspored vrsta je u catalog.ts. */
export const KIND_CATEGORY_IDS = ['top', 'outer', 'dress', 'bottom', 'shoes', 'accessory'] as const;
export type KindCategoryId = (typeof KIND_CATEGORY_IDS)[number];

/**
 * Vektorski "izgled" odjevnog predmeta na silueti. Same SVG oblike crta UI sloj
 * (src/ui/silhouette), ovdje su samo identifikatori.
 */
export const STYLE_VARIANTS = [
  'cap',
  'hat',
  'scarf',
  'tee-short',
  'tee-long',
  'tank',
  'shirt',
  'sweater',
  'hoodie',
  'vest',
  'jacket',
  'coat',
  'dress',
  'belt',
  'pants-straight',
  'shorts',
  'skirt',
  'sneakers',
  'boots',
  'shoes',
] as const;
export type StyleVariant = (typeof STYLE_VARIANTS)[number];
