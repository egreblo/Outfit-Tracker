/**
 * Generator outfita iz ormara (bez AI-a, samo pravila + slučajnost).
 *
 * Ideja: outfit je skup "slotova" (jakna, gornji dio, hlače, obuća, šal…).
 * Za svaki slot biramo komad iz ormara koji odgovara vremenu, uz veću šansu za
 * komade koji se dobro slažu bojom s već odabranima i koji su dugo nenošeni.
 * Zaključani komadi se ne mijenjaju.
 */
import { coversLegs } from './catalog';
import { colorHarmony } from './colors';
import { pickWeighted, type Rng } from './random';
import type { ItemStats } from './stats';
import type { Id, Item } from './types';
import { itemFitsWeather, type WeatherNeeds } from './weather';
import type { Layer, Zone } from './vocabulary';

export type SlotId = 'head' | 'neck' | 'outer' | 'mid' | 'base' | 'under' | 'waist' | 'legs' | 'feet';

/** Slotovi od glave do pete (redoslijed prikaza). */
export const SLOT_ORDER: readonly SlotId[] = ['head', 'neck', 'outer', 'mid', 'base', 'under', 'waist', 'legs', 'feet'];

export const SLOT_DEFS: Record<SlotId, { zone: Zone; layer: Layer | null }> = {
  head: { zone: 'head', layer: null },
  neck: { zone: 'neck', layer: null },
  outer: { zone: 'body', layer: 'outer' },
  mid: { zone: 'body', layer: 'mid' },
  base: { zone: 'body', layer: 'base' },
  under: { zone: 'body', layer: 'under' },
  waist: { zone: 'waist', layer: null },
  legs: { zone: 'legs', layer: null },
  feet: { zone: 'feet', layer: null },
};

/** Redoslijed odabira: prvo najvažniji slotovi, da se ostali prilagode njima. */
const PICK_ORDER: readonly SlotId[] = ['base', 'legs', 'feet', 'outer', 'mid', 'under', 'neck', 'head', 'waist'];

/** Kojem slotu predmet pripada. */
export function itemSlot(item: Pick<Item, 'zone' | 'layer'>): SlotId {
  switch (item.zone) {
    case 'head':
      return 'head';
    case 'neck':
      return 'neck';
    case 'waist':
      return 'waist';
    case 'legs':
      return 'legs';
    case 'feet':
      return 'feet';
    case 'body':
      return item.layer === 'outer' ? 'outer' : item.layer === 'mid' ? 'mid' : item.layer === 'under' ? 'under' : 'base';
  }
}

/** Koji slotovi su potrebni za ovo vrijeme. */
export function requiredSlots(needs: WeatherNeeds): SlotId[] {
  const slots: SlotId[] = ['base', 'legs', 'feet'];
  if (needs.band === 'cold' || needs.band === 'cool' || needs.rain) slots.push('outer');
  if (needs.band === 'cold') slots.push('mid');
  return slots;
}

/** Komadi koji dolaze u obzir za slot (odgovaraju vremenu; ako ih nema, svi iz tog slota). */
export function slotCandidates(items: readonly Item[], slot: SlotId, needs: WeatherNeeds): Item[] {
  const inSlot = items.filter((i) => !i.archivedAt && itemSlot(i) === slot);
  const fitting = inSlot.filter((i) => itemFitsWeather(i, needs));
  return fitting.length > 0 ? fitting : inSlot;
}

function average(values: number[], fallback: number): number {
  return values.length === 0 ? fallback : values.reduce((a, b) => a + b, 0) / values.length;
}

/** Težina kandidata: slaganje boja + bonus za dugo nenošeno − kazna za nedavno nošeno. */
function candidateWeight(item: Item, stat: ItemStats | undefined, chosen: readonly Item[]): number {
  const idle = stat?.idleDays ?? 0;
  const idleBonus = Math.min(idle, 120) / 120;
  const recentPenalty = stat && stat.wearCount > 0 && idle <= 2 ? 0.6 : 0;
  const harmony = average(chosen.map((c) => colorHarmony(item.color, c.color)), 0.7);
  return Math.max(0.05, 0.4 + idleBonus + harmony - recentPenalty);
}

/** Kandidati za slot poredani od "najboljeg" (za kolutove u UI-ju). */
export function rankCandidates(
  items: readonly Item[],
  slot: SlotId,
  needs: WeatherNeeds,
  stats: ReadonlyMap<Id, ItemStats>,
  others: readonly Item[],
): Item[] {
  return slotCandidates(items, slot, needs)
    .map((item) => ({ item, weight: candidateWeight(item, stats.get(item.id), others) }))
    .sort((a, b) => b.weight - a.weight)
    .map((e) => e.item);
}

export interface GeneratorInput {
  items: readonly Item[];
  stats: ReadonlyMap<Id, ItemStats>;
  needs: WeatherNeeds;
  /** Zaključani slotovi: slot -> id komada. */
  locked?: Partial<Record<SlotId, Id>>;
  /** Dodatni slotovi koje korisnik želi (npr. šal, podmajica). */
  extraSlots?: readonly SlotId[];
}

export interface GeneratedOutfit {
  slots: Partial<Record<SlotId, Id>>;
  /** 0..1 — ukupna ocjena (slaganje boja + iskorištenje zaboravljenih komada). */
  score: number;
}

function buildAttempt(input: GeneratorInput, wanted: ReadonlySet<SlotId>, rng: Rng): GeneratedOutfit {
  const byId = new Map(input.items.map((i) => [i.id, i]));
  const chosen = new Map<SlotId, Item>();

  for (const slot of PICK_ORDER) {
    if (!wanted.has(slot)) continue;
    const lockedId = input.locked?.[slot];
    const lockedItem = lockedId ? byId.get(lockedId) : undefined;
    if (lockedItem) {
      chosen.set(slot, lockedItem);
      continue;
    }
    // Haljina pokriva noge — hlače tada nisu potrebne.
    if (slot === 'legs' && [...chosen.values()].some((i) => coversLegs(i.kind))) continue;
    const candidates = slotCandidates(input.items, slot, input.needs);
    const picked = pickWeighted(
      candidates,
      candidates.map((c) => candidateWeight(c, input.stats.get(c.id), [...chosen.values()])),
      rng,
    );
    if (picked) chosen.set(slot, picked);
  }

  const picked = [...chosen.values()];
  const harmonies: number[] = [];
  for (let i = 0; i < picked.length; i++) {
    for (let j = i + 1; j < picked.length; j++) {
      harmonies.push(colorHarmony((picked[i] as Item).color, (picked[j] as Item).color));
    }
  }
  const idleBonus = average(picked.map((i) => Math.min(input.stats.get(i.id)?.idleDays ?? 0, 120) / 120), 0);
  const score = average(harmonies, 0.7) * 0.75 + idleBonus * 0.25;

  const slots: Partial<Record<SlotId, Id>> = {};
  for (const [slot, item] of chosen) slots[slot] = item.id;
  return { slots, score };
}

/** Pravi nekoliko pokušaja i vraća najbolje ocijenjen outfit. */
export function generateOutfit(input: GeneratorInput, rng: Rng, attempts = 24): GeneratedOutfit {
  const wanted = new Set<SlotId>([
    ...requiredSlots(input.needs),
    ...(input.extraSlots ?? []),
    ...(Object.keys(input.locked ?? {}) as SlotId[]),
  ]);
  let best = buildAttempt(input, wanted, rng);
  for (let i = 1; i < attempts; i++) {
    const attempt = buildAttempt(input, wanted, rng);
    if (attempt.score > best.score) best = attempt;
  }
  return best;
}
