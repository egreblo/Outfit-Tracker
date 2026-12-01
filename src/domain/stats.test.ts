import { describe, expect, it } from 'vitest';
import { averageCostPerWear, computeItemStats, latestWearBefore, mostWorn, utilization, wearStreak } from './stats';
import { makeItem, makeWear } from './testing';

const TODAY = '2026-11-30';

describe('stats', () => {
  it('computeItemStats broji nošenja, zadnji dan i cijenu po nošenju', () => {
    const shirt = makeItem({ kind: 'tshirt', priceCents: 2000 });
    const jeans = makeItem({ kind: 'jeans' });
    const wears = [makeWear('2026-11-28', [shirt.id, jeans.id]), makeWear('2026-11-29', [shirt.id])];
    const stats = computeItemStats([shirt, jeans], wears, TODAY);

    expect(stats.get(shirt.id)).toMatchObject({ wearCount: 2, lastWornOn: '2026-11-29', idleDays: 1, costPerWearCents: 1000 });
    expect(stats.get(jeans.id)).toMatchObject({ wearCount: 1, lastWornOn: '2026-11-28', idleDays: 2, costPerWearCents: null });
  });

  it('nenošen komad računa dane od dodavanja u ormar', () => {
    const vest = makeItem({ kind: 'vest', createdAt: '2026-09-01T10:00:00.000Z' });
    const stats = computeItemStats([vest], [], TODAY);
    expect(stats.get(vest.id)).toMatchObject({ wearCount: 0, lastWornOn: null, idleDays: 90 });
  });

  it('wearStreak broji uzastopne dane (danas je opcionalan)', () => {
    const wears = [makeWear('2026-11-27', ['a']), makeWear('2026-11-28', ['a']), makeWear('2026-11-29', ['a'])];
    expect(wearStreak(wears, TODAY)).toBe(3);
    expect(wearStreak([...wears, makeWear(TODAY, ['a'])], TODAY)).toBe(4);
    expect(wearStreak([makeWear('2026-11-20', ['a'])], TODAY)).toBe(0);
  });

  it('utilization razvrstava predmete po neaktivnosti', () => {
    const a = makeItem({ createdAt: '2026-11-25T00:00:00.000Z' }); // 5 dana
    const b = makeItem({ createdAt: '2026-10-01T00:00:00.000Z' }); // 60 dana
    const c = makeItem({ createdAt: '2026-06-01T00:00:00.000Z' }); // 182 dana
    const stats = computeItemStats([a, b, c], [], TODAY);
    expect(utilization([a, b, c], stats)).toEqual({ total: 3, worn30: 1, worn90: 1, idle90: 1 });
  });

  it('mostWorn i averageCostPerWear', () => {
    const a = makeItem({ priceCents: 3000 });
    const b = makeItem({ priceCents: 1000 });
    const wears = [makeWear('2026-11-28', [a.id, b.id]), makeWear('2026-11-29', [a.id])];
    const stats = computeItemStats([a, b], wears, TODAY);
    expect(mostWorn([a, b], stats, 1).map((e) => e.item.id)).toEqual([a.id]);
    expect(averageCostPerWear(stats)).toBe(1250); // a: 3000/2 = 1500, b: 1000/1 = 1000 -> prosjek 1250
  });

  it('latestWearBefore vraća zadnje nošenje prije zadanog dana', () => {
    const wears = [makeWear('2026-11-27', ['a']), makeWear('2026-11-29', ['b']), makeWear(TODAY, ['c'])];
    expect(latestWearBefore(wears, TODAY)?.itemIds).toEqual(['b']);
    expect(latestWearBefore([], TODAY)).toBeNull();
  });
});
