import { describe, expect, it } from 'vitest';
import { generateOutfit, itemSlot, rankCandidates, requiredSlots } from './generator';
import { mulberry32 } from './random';
import { computeItemStats } from './stats';
import { makeItem } from './testing';
import type { WeatherNeeds } from './weather';

const TODAY = '2026-12-01';
const COLD: WeatherNeeds = { band: 'cold', rain: false, windy: false };
const HOT: WeatherNeeds = { band: 'hot', rain: false, windy: false };

function wardrobe() {
  return [
    makeItem({ kind: 'sweater', color: 'gray' }),
    makeItem({ kind: 'tshirt', color: 'white' }),
    makeItem({ kind: 'jeans', color: 'blue' }),
    makeItem({ kind: 'shorts', color: 'beige' }),
    makeItem({ kind: 'boots', color: 'brown' }),
    makeItem({ kind: 'sneakers', color: 'white' }),
    makeItem({ kind: 'jacket', color: 'black' }),
  ];
}

describe('generator', () => {
  it('itemSlot i requiredSlots', () => {
    expect(itemSlot(makeItem({ kind: 'jacket' }))).toBe('outer');
    expect(itemSlot(makeItem({ kind: 'tshirt' }))).toBe('base');
    expect(itemSlot(makeItem({ kind: 'scarf' }))).toBe('neck');
    expect(requiredSlots(COLD)).toEqual(['base', 'legs', 'feet', 'outer', 'mid']);
    expect(requiredSlots(HOT)).toEqual(['base', 'legs', 'feet']);
  });

  it('isti seed daje isti outfit', () => {
    const items = wardrobe();
    const stats = computeItemStats(items, [], TODAY);
    const a = generateOutfit({ items, stats, needs: COLD }, mulberry32(7));
    const b = generateOutfit({ items, stats, needs: COLD }, mulberry32(7));
    expect(a).toEqual(b);
  });

  it('po hladnom bira topli sloj, a ne kratke hlače', () => {
    const items = wardrobe();
    const stats = computeItemStats(items, [], TODAY);
    const outfit = generateOutfit({ items, stats, needs: COLD }, mulberry32(1));
    const byId = new Map(items.map((i) => [i.id, i]));
    expect(byId.get(outfit.slots.legs as string)?.kind).toBe('jeans');
    expect(byId.get(outfit.slots.feet as string)?.kind).toBe('boots');
    expect(outfit.slots.outer).toBeDefined();
    expect(outfit.slots.mid).toBeDefined();
  });

  it('po vrućini bira kratke hlače i ne traži jaknu', () => {
    const items = wardrobe();
    const stats = computeItemStats(items, [], TODAY);
    const outfit = generateOutfit({ items, stats, needs: HOT }, mulberry32(3));
    const byId = new Map(items.map((i) => [i.id, i]));
    expect(byId.get(outfit.slots.legs as string)?.kind).toBe('shorts');
    expect(outfit.slots.outer).toBeUndefined();
  });

  it('zaključani komad ostaje, a ostalo se mijenja', () => {
    const items = wardrobe();
    const stats = computeItemStats(items, [], TODAY);
    const sweater = items[0]!;
    for (let seed = 1; seed <= 5; seed++) {
      const outfit = generateOutfit({ items, stats, needs: COLD, locked: { mid: sweater.id } }, mulberry32(seed));
      expect(outfit.slots.mid).toBe(sweater.id);
    }
  });

  it('haljina pokriva noge — slot "legs" se preskače', () => {
    const items = [makeItem({ kind: 'dress', color: 'red' }), makeItem({ kind: 'jeans', color: 'blue' }), makeItem({ kind: 'sneakers', color: 'white' })];
    const stats = computeItemStats(items, [], TODAY);
    const outfit = generateOutfit({ items, stats, needs: HOT }, mulberry32(2));
    expect(outfit.slots.base).toBe(items[0]!.id);
    expect(outfit.slots.legs).toBeUndefined();
  });

  it('rankCandidates stavlja dugo nenošeno ispred nedavno nošenog', () => {
    const fresh = makeItem({ kind: 'tshirt', color: 'white', createdAt: '2026-11-30T00:00:00.000Z' });
    const forgotten = makeItem({ kind: 'tshirt', color: 'white', createdAt: '2026-06-01T00:00:00.000Z' });
    const stats = computeItemStats([fresh, forgotten], [], TODAY);
    const ranked = rankCandidates([fresh, forgotten], 'base', { band: 'warm', rain: false, windy: false }, stats, []);
    expect(ranked[0]?.id).toBe(forgotten.id);
  });
});
