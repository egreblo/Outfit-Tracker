import { describe, expect, it } from 'vitest';
import { applyKind, centsToInput, draftFromItem, draftToNewItem, emptyDraft, parsePriceToCents, suggestName } from './itemDraft';
import { makeItem } from '@/domain/testing';

describe('draft', () => {
  it('parsePriceToCents razumije različite zapise', () => {
    expect(parsePriceToCents('20')).toBe(2000);
    expect(parsePriceToCents('20,5')).toBe(2050);
    expect(parsePriceToCents('20.50')).toBe(2050);
    expect(parsePriceToCents('€ 19,99')).toBe(1999);
    expect(parsePriceToCents('')).toBeNull();
    expect(parsePriceToCents('abc')).toBeNull();
  });

  it('centsToInput je inverz', () => {
    expect(centsToInput(2050)).toBe('20,50');
    expect(centsToInput(null)).toBe('');
  });

  it('applyKind postavlja zadane vrijednosti nove vrste', () => {
    const draft = applyKind(emptyDraft(), 'shorts');
    expect(draft.kind).toBe('shorts');
    expect(draft.styleVariant).toBe('shorts');
    expect(draft.tempBands).toEqual(['warm', 'hot']);
  });

  it('draftToNewItem izvodi zonu i sloj iz vrste i čisti prazna polja', () => {
    const draft = { ...emptyDraft('jacket'), brand: '  Zara ', size: '', price: '45,00' };
    const item = draftToNewItem(draft, 'Crna jakna');
    expect(item).toMatchObject({ name: 'Crna jakna', zone: 'body', layer: 'outer', brand: 'Zara', size: null, priceCents: 4500 });
  });

  it('suggestName slaže naziv iz vrste i boje', () => {
    expect(suggestName({ kind: 'shirt', colorName: 'lightblue' })).toBe('Košulja (svijetloplava)');
    expect(suggestName({ kind: 'jeans', colorName: 'black' })).toBe('Traperice (crna)');
  });

  it('draftFromItem pa draftToNewItem čuva podatke', () => {
    const original = makeItem({ kind: 'jeans', color: 'blue', brand: 'Levi', priceCents: 4200 });
    const roundTrip = draftToNewItem(draftFromItem(original), 'x');
    expect(roundTrip).toMatchObject({ name: original.name, kind: 'jeans', zone: 'legs', color: original.color, brand: 'Levi', priceCents: 4200 });
  });
});
