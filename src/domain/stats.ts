/**
 * Statistika: koliko je koji predmet nošen, niz dana, iskorištenost ormara…
 * Sve se računa iz popisa predmeta i nošenja (jedan izvor istine, bez dupliciranja u bazi).
 */
import { addDays, daysBetween, dayOfTimestamp, type DayString } from './dates';
import type { Id, Item, Wear } from './types';

export interface ItemStats {
  wearCount: number;
  lastWornOn: DayString | null;
  /** Dana od zadnjeg nošenja (ili od dodavanja u ormar ako nikad nije nošen). */
  idleDays: number;
  /** Cijena po nošenju u centima; null ako nema cijene ili nošenja. */
  costPerWearCents: number | null;
}

export function computeItemStats(items: readonly Item[], wears: readonly Wear[], today: DayString): Map<Id, ItemStats> {
  const counts = new Map<Id, number>();
  const last = new Map<Id, DayString>();
  for (const wear of wears) {
    for (const id of wear.itemIds) {
      counts.set(id, (counts.get(id) ?? 0) + 1);
      const prev = last.get(id);
      if (!prev || wear.wornOn > prev) last.set(id, wear.wornOn);
    }
  }
  const result = new Map<Id, ItemStats>();
  for (const item of items) {
    const wearCount = counts.get(item.id) ?? 0;
    const lastWornOn = last.get(item.id) ?? null;
    const since = lastWornOn ?? dayOfTimestamp(item.createdAt);
    result.set(item.id, {
      wearCount,
      lastWornOn,
      idleDays: Math.max(0, daysBetween(since, today)),
      costPerWearCents: item.priceCents !== null && wearCount > 0 ? Math.round(item.priceCents / wearCount) : null,
    });
  }
  return result;
}

/** Broj uzastopnih dana s nošenjem do danas (ili do jučer, ako danas još nije zabilježeno). */
export function wearStreak(wears: readonly Wear[], today: DayString): number {
  const days = new Set(wears.map((w) => w.wornOn));
  let cursor = days.has(today) ? today : addDays(today, -1);
  let streak = 0;
  while (days.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export interface Utilization {
  total: number;
  /** Nošeno u zadnjih 30 dana. */
  worn30: number;
  /** Nošeno prije 30–90 dana. */
  worn90: number;
  /** Nenošeno 90 i više dana. */
  idle90: number;
}

export function utilization(items: readonly Item[], stats: ReadonlyMap<Id, ItemStats>): Utilization {
  let worn30 = 0;
  let worn90 = 0;
  let idle90 = 0;
  for (const item of items) {
    const idle = stats.get(item.id)?.idleDays ?? 0;
    if (idle < 30) worn30 += 1;
    else if (idle < 90) worn90 += 1;
    else idle90 += 1;
  }
  return { total: items.length, worn30, worn90, idle90 };
}

export function mostWorn(items: readonly Item[], stats: ReadonlyMap<Id, ItemStats>, limit: number): Array<{ item: Item; wearCount: number }> {
  return items
    .map((item) => ({ item, wearCount: stats.get(item.id)?.wearCount ?? 0 }))
    .filter((e) => e.wearCount > 0)
    .sort((a, b) => b.wearCount - a.wearCount)
    .slice(0, limit);
}

/** Prosječna cijena po nošenju (u centima) preko svih predmeta koji imaju cijenu i nošenja. */
export function averageCostPerWear(stats: ReadonlyMap<Id, ItemStats>): number | null {
  const values = [...stats.values()].map((s) => s.costPerWearCents).filter((v): v is number => v !== null);
  if (values.length === 0) return null;
  return Math.round(values.reduce((a, b) => a + b, 0) / values.length);
}

/** Zadnje nošenje prije zadanog dana (za prikaz "Jučer si nosio/la"). */
export function latestWearBefore(wears: readonly Wear[], day: DayString): Wear | null {
  let best: Wear | null = null;
  for (const wear of wears) {
    if (wear.wornOn < day && (!best || wear.wornOn > best.wornOn || (wear.wornOn === best.wornOn && wear.createdAt > best.createdAt))) {
      best = wear;
    }
  }
  return best;
}
