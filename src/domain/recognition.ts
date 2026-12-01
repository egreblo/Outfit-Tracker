/**
 * Prepoznavanje outfita sa slike: koje dijelove odjeće model vidi na osobi i koji komad iz
 * ormara im najviše odgovara. Čista logika — sam model (strojno učenje) je u services/vision,
 * a ovdje se samo uparuje "dio sa slike + boja" s komadima iz ormara.
 *
 * Pragovi ispod su početne procjene; točnost se provjerava testom na stvarnom ormaru.
 */
import { hexToRgb, matchDistance, rgbToHex } from './colors';
import type { Id, Item } from './types';

/** Dijelovi outfita koje model razlikuje, redoslijedom od glave do stopala. */
export const GARMENT_PARTS = ['hat', 'scarf', 'upper', 'dress', 'belt', 'skirt', 'pants', 'shoes'] as const;
export type GarmentPart = (typeof GARMENT_PARTS)[number];

/** Boja dijela na slici i koliki udio dijela zauzima (0–1). */
export interface RegionColor {
  hex: string;
  share: number;
}

/** Dio odjeće prepoznat na slici (isječak slike je dio porta, vidi ports.ts). */
export interface DetectedPart {
  part: GarmentPart;
  /** Udio površine cijele slike (0–1). */
  area: number;
  /** Dominantne boje dijela, najveća prva. */
  colors: RegionColor[];
}

/** Koji komadi iz ormara dolaze u obzir za koji dio. Skupovi se ne preklapaju. */
export const PART_ACCEPTS: Record<GarmentPart, (item: Item) => boolean> = {
  hat: (item) => item.zone === 'head',
  scarf: (item) => item.zone === 'neck',
  // Na slici se vidi vanjski sloj (ili jedini), podmajica ne dolazi u obzir.
  upper: (item) => item.zone === 'body' && item.layer !== 'under' && item.kind !== 'dress',
  dress: (item) => item.kind === 'dress',
  belt: (item) => item.zone === 'waist',
  skirt: (item) => item.kind === 'skirt',
  pants: (item) => item.zone === 'legs' && item.kind !== 'skirt',
  shoes: (item) => item.zone === 'feet',
};

/** Dio slike manji od ovog udjela smatra se šumom (npr. slučajno prepoznata kapa). */
export const MIN_PART_AREA = 0.01;
/** Prijedlog je "siguran" ako je razlika boje najsličnijeg komada najviše ovoliko… */
export const SURE_MAX_DISTANCE = 14;
/** …i ako je on od drugog najsličnijeg bolji za barem ovoliko. */
export const SURE_MIN_MARGIN = 5;
/** Koliko se prijedloga nudi kad prepoznavanje nije sigurno. */
export const SUGGESTION_COUNT = 3;
/** Nijanse bliže od ovoga (po matchDistance) smatraju se istom bojom: sjene i nabori na istoj tkanini. */
export const MERGE_DISTANCE = 16;
/**
 * Dio odjeće na slici može imati više različitih boja (npr. jakna otvorena preko majice, a model
 * ponekad uhvati i dio pozadine). Komad se najviše uspoređuje s najzastupljenijom bojom; svaka druga
 * boja vrijedi tek uz kaznu: ovoliko plus do RARE_COLOR_PENALTY ovisno o tome koliko je rijetka.
 */
export const SECONDARY_COLOR_PENALTY = 8;
export const RARE_COLOR_PENALTY = 12;

export interface RankedItem {
  item: Item;
  /** Razlika boje dijela i komada (manje = sličnije), vidi matchDistance. */
  distance: number;
}

export function itemsForPart(part: GarmentPart, items: readonly Item[]): Item[] {
  return items.filter(PART_ACCEPTS[part]);
}

/** Spaja nijanse koje se jedva razlikuju u jednu (prosjek po udjelu); najzastupljenija je prva. */
export function mergeSimilarColors(colors: readonly RegionColor[]): RegionColor[] {
  const groups: Array<{ share: number; rgb: [number, number, number] }> = [];
  for (const color of [...colors].sort((a, b) => b.share - a.share)) {
    const rgb = hexToRgb(color.hex);
    const near = groups.find((group) => matchDistance(rgbToHex(...group.rgb), color.hex) < MERGE_DISTANCE);
    if (!near) {
      groups.push({ share: color.share, rgb });
      continue;
    }
    const total = near.share + color.share;
    near.rgb = near.rgb.map((value, i) => (value * near.share + (rgb[i] as number) * color.share) / total) as [number, number, number];
    near.share = total;
  }
  return groups.sort((a, b) => b.share - a.share).map((group) => ({ hex: rgbToHex(...group.rgb), share: group.share }));
}

/** Razlika komada i dijela sa slike: najbliža od boja dijela, uz kaznu za sporedne boje. */
function distanceToRegion(regionColors: readonly RegionColor[], item: Item): number {
  return Math.min(
    ...regionColors.map((color, index) => {
      const penalty = index === 0 ? 0 : SECONDARY_COLOR_PENALTY + RARE_COLOR_PENALTY * (1 - color.share);
      return matchDistance(color.hex, item.color.hex) + penalty;
    }),
  );
}

/**
 * Komadi koji dolaze u obzir za dio, od najsličnijeg boji. Kad su dva gotovo jednako slična
 * (npr. dvije bijele majice), ispred je onaj koji se češće nosi.
 */
export function rankItems(part: GarmentPart, colors: readonly RegionColor[], items: readonly Item[], wearCounts?: ReadonlyMap<Id, number>): RankedItem[] {
  if (colors.length === 0) return [];
  const regionColors = mergeSimilarColors(colors);
  return itemsForPart(part, items)
    .map((item) => ({ item, distance: distanceToRegion(regionColors, item) }))
    .sort((a, b) => {
      const bucket = Math.round(a.distance / 2) - Math.round(b.distance / 2);
      if (bucket !== 0) return bucket;
      const worn = (wearCounts?.get(b.item.id) ?? 0) - (wearCounts?.get(a.item.id) ?? 0);
      return worn !== 0 ? worn : a.distance - b.distance;
    });
}

export interface PartSuggestion {
  part: GarmentPart;
  area: number;
  /** Svi komadi koji dolaze u obzir, od najsličnijeg (prazno ako u ormaru nema ništa za taj dio). */
  candidates: RankedItem[];
  /** Je li najsličniji komad dovoljno siguran da se ne traži potvrda. */
  sure: boolean;
}

function isSure(candidates: readonly RankedItem[]): boolean {
  const [best, second] = candidates;
  if (!best || best.distance > SURE_MAX_DISTANCE) return false;
  return !second || second.distance - best.distance >= SURE_MIN_MARGIN;
}

/** Dijelovi prepoznati na slici -> prijedlozi komada iz ormara (redoslijed od glave do stopala). */
export function suggestOutfit(detected: readonly DetectedPart[], items: readonly Item[], wearCounts?: ReadonlyMap<Id, number>): PartSuggestion[] {
  return detected
    .filter((d) => d.area >= MIN_PART_AREA && d.colors.length > 0)
    .map((d) => {
      const candidates = rankItems(d.part, d.colors, items, wearCounts);
      return { part: d.part, area: d.area, candidates, sure: isSure(candidates) };
    })
    .sort((a, b) => GARMENT_PARTS.indexOf(a.part) - GARMENT_PARTS.indexOf(b.part));
}
