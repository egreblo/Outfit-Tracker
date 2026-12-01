import { describe, expect, it } from 'vitest';
import { KINDS_BY_CATEGORY, categoryOfKind, firstKindOf, kindHasFit, kindsInZone } from './catalog';
import { GARMENT_KINDS, KIND_CATEGORY_IDS, ZONES } from './vocabulary';

describe('catalog', () => {
  it('svaka vrsta je u točno jednoj kategoriji (nova vrsta bez kategorije ruši test)', () => {
    for (const kind of GARMENT_KINDS) {
      const owners = KIND_CATEGORY_IDS.filter((id) => KINDS_BY_CATEGORY[id].includes(kind));
      expect(owners, kind).toHaveLength(1);
    }
  });

  it('svaka kategorija ima barem jednu vrstu', () => {
    for (const id of KIND_CATEGORY_IDS) expect(KINDS_BY_CATEGORY[id].length, id).toBeGreaterThan(0);
  });

  it('categoryOfKind i firstKindOf', () => {
    expect(categoryOfKind('jeans')).toBe('bottom');
    expect(categoryOfKind('coat')).toBe('outer');
    expect(firstKindOf('top')).toBe('tshirt');
    expect(firstKindOf('shoes')).toBe('sneakers');
  });

  it('kindHasFit: samo odjeća na tijelu i nogama', () => {
    expect(kindHasFit('shirt')).toBe(true);
    expect(kindHasFit('dress')).toBe(true);
    expect(kindHasFit('jeans')).toBe(true);
    expect(kindHasFit('sneakers')).toBe(false);
    expect(kindHasFit('cap')).toBe(false);
    expect(kindHasFit('belt')).toBe(false);
    expect(kindHasFit('scarf')).toBe(false);
  });

  it('kindsInZone pokriva sve vrste', () => {
    const all = ZONES.flatMap((zone) => kindsInZone(zone));
    expect(all.sort()).toEqual([...GARMENT_KINDS].sort());
  });
});
