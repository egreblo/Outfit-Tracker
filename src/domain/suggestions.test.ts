import { describe, expect, it } from 'vitest';
import { addedOnDay, lastAddedKind, recentBrands } from './suggestions';
import { makeItem } from './testing';

describe('suggestions', () => {
  it('recentBrands: najnovije prve, bez duplikata i praznih', () => {
    const items = [
      makeItem({ brand: 'Zara', createdAt: '2026-01-01T10:00:00.000Z' }),
      makeItem({ brand: 'Mango', createdAt: '2026-03-01T10:00:00.000Z' }),
      makeItem({ brand: 'zara', createdAt: '2026-05-01T10:00:00.000Z' }),
      makeItem({ brand: null, createdAt: '2026-06-01T10:00:00.000Z' }),
      makeItem({ brand: '  ', createdAt: '2026-07-01T10:00:00.000Z' }),
    ];
    expect(recentBrands(items)).toEqual(['zara', 'Mango']);
    expect(recentBrands(items, 1)).toEqual(['zara']);
  });

  it('lastAddedKind vraća vrstu najnovijeg predmeta', () => {
    const items = [
      makeItem({ kind: 'jeans', createdAt: '2026-03-01T10:00:00.000Z' }),
      makeItem({ kind: 'shirt', createdAt: '2026-05-01T10:00:00.000Z' }),
      makeItem({ kind: 'boots', createdAt: '2026-02-01T10:00:00.000Z' }),
    ];
    expect(lastAddedKind(items)).toBe('shirt');
    expect(lastAddedKind([])).toBeNull();
  });

  it('addedOnDay broji predmete dodane na zadani lokalni dan', () => {
    const noon = (y: number, m: number, d: number) => new Date(y, m - 1, d, 12).toISOString();
    const items = [
      makeItem({ createdAt: noon(2026, 12, 1) }),
      makeItem({ createdAt: noon(2026, 12, 1) }),
      makeItem({ createdAt: noon(2026, 11, 30) }),
    ];
    expect(addedOnDay(items, '2026-12-01')).toBe(2);
    expect(addedOnDay(items, '2026-11-30')).toBe(1);
    expect(addedOnDay(items, '2026-10-01')).toBe(0);
  });
});
