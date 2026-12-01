/**
 * Prijedlozi i brojači izvedeni iz ormara (npr. "nedavne marke" u čarobnjaku za unos).
 */
import { toDay, type DayString } from './dates';
import type { Item } from './types';
import type { GarmentKind } from './vocabulary';

/** Marke koje je korisnik nedavno unosio (od najnovije), bez duplikata. */
export function recentBrands(items: readonly Item[], limit = 4): string[] {
  const seen = new Set<string>();
  const brands: string[] = [];
  for (const item of [...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt))) {
    const brand = item.brand?.trim();
    if (!brand || seen.has(brand.toLowerCase())) continue;
    seen.add(brand.toLowerCase());
    brands.push(brand);
    if (brands.length === limit) break;
  }
  return brands;
}

/** Vrsta zadnje dodanog predmeta (zadana vrsta kad se unosi više istih zaredom); null ako je ormar prazan. */
export function lastAddedKind(items: readonly Item[]): GarmentKind | null {
  let latest: Item | null = null;
  for (const item of items) {
    if (!latest || item.createdAt > latest.createdAt) latest = item;
  }
  return latest?.kind ?? null;
}

/** Koliko je predmeta dodano na zadani (lokalni) dan — za brojač "7 od 10 danas". */
export function addedOnDay(items: readonly Item[], day: DayString): number {
  return items.filter((item) => toDay(new Date(item.createdAt)) === day).length;
}
