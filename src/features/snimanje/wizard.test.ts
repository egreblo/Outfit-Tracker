import { describe, expect, it } from 'vitest';
import { emptyDraft } from '../shared/itemDraft';
import { changeKind, priceStepIsEmpty, seasonsSummary, sizeOptions, startDraft, stepsFor, summaryChips } from './wizard';

describe('wizard', () => {
  it('stepsFor preskače fit za obuću i dodatke', () => {
    expect(stepsFor('shirt')).toEqual(['kind', 'condition', 'fit', 'brand', 'price']);
    expect(stepsFor('jeans')).toContain('fit');
    expect(stepsFor('sneakers')).toEqual(['kind', 'condition', 'brand', 'price']);
    expect(stepsFor('cap')).not.toContain('fit');
  });

  it('startDraft uzima vrstu i prepoznatu boju te zadani fit', () => {
    const draft = startDraft('shirt', { name: 'lightblue', hex: '#A9BCD3' });
    expect(draft).toMatchObject({ kind: 'shirt', colorName: 'lightblue', colorHex: '#A9BCD3', condition: 'new', fit: 'regular' });
    expect(startDraft('sneakers', { name: 'white', hex: '#fff' }).fit).toBeNull();
  });

  it('changeKind mijenja izgled i sezone, a fit prati smisao vrste', () => {
    const shirt = startDraft('shirt', { name: 'blue', hex: '#2c4a7c' });
    const shoes = changeKind({ ...shirt, fit: 'oversized' }, 'boots');
    expect(shoes).toMatchObject({ kind: 'boots', styleVariant: 'boots', fit: null, waterproof: true });
    // odabrani fit ostaje kad se prelazi između odjeće na tijelu i nogama
    expect(changeKind({ ...shirt, fit: 'oversized' }, 'jeans').fit).toBe('oversized');
    // nakon obuće se fit vraća na "regularni"
    expect(changeKind(shoes, 'shirt').fit).toBe('regular');
  });

  it('sizeOptions: brojevi za obuću, slova za ostalo', () => {
    expect(sizeOptions('sneakers')).toContain('42');
    expect(sizeOptions('shirt')).toEqual(['XS', 'S', 'M', 'L', 'XL']);
    expect(sizeOptions('cap')).toEqual(['XS', 'S', 'M', 'L', 'XL']);
  });

  it('seasonsSummary', () => {
    expect(seasonsSummary(['summer', 'spring'])).toBe('Proljeće / ljeto');
    expect(seasonsSummary(['spring', 'summer', 'autumn', 'winter'])).toBe('Cijela godina');
    expect(seasonsSummary(['winter'])).toBe('Zima');
    expect(seasonsSummary([])).toBeNull();
  });

  it('summaryChips: prvo prepoznato, zatim uneseno', () => {
    const draft = {
      ...startDraft('shirt', { name: 'lightblue', hex: '#A9BCD3' }),
      brand: ' Zara ',
      size: 'M',
      price: '29,90',
      purchasedOn: '2026-11-30',
      store: 'Zara Zagreb',
    };
    const chips = summaryChips(draft);
    expect(chips.slice(0, 2)).toEqual([
      { label: 'Svijetloplava', tone: 'auto' },
      { label: 'Proljeće / ljeto / jesen', tone: 'auto' },
    ]);
    const entered = chips.filter((c) => c.tone === 'entered').map((c) => c.label);
    expect(entered.slice(0, 3)).toEqual(['Košulja', 'Novo', 'Regularni']);
    expect(entered).toContain('Zara');
    expect(entered).toContain('M');
    expect(entered.some((label) => /^29,90\s€$/.test(label))).toBe(true); // Intl koristi nelomljivi razmak
    expect(entered).toContain('30. 11. 2026.');
    expect(entered).toContain('Zara Zagreb');
  });

  it('summaryChips ne prikazuje prazna polja ni fit koji ne vrijedi', () => {
    const chips = summaryChips(startDraft('sneakers', { name: 'white', hex: '#fff' })).map((c) => c.label);
    expect(chips).toEqual(['Bijela', 'Proljeće / ljeto / jesen', 'Tenisice', 'Novo']);
  });

  it('priceStepIsEmpty', () => {
    expect(priceStepIsEmpty(emptyDraft())).toBe(true);
    expect(priceStepIsEmpty({ ...emptyDraft(), price: '10' })).toBe(false);
    expect(priceStepIsEmpty({ ...emptyDraft(), store: ' ' })).toBe(true);
    expect(priceStepIsEmpty({ ...emptyDraft(), purchasedOn: '2026-01-01' })).toBe(false);
  });
});
