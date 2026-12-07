import { describe, expect, it } from 'vitest';
import { GUESS_COUNT, initialKind, rankKinds, suggestedKinds } from './kindGuess';
import { GARMENT_KINDS, type GarmentKind } from './vocabulary';

/** Sličnosti u kojima je zadana vrsta najsličnija, a ostale jednako (slabije) slične. */
function similarities(best: Partial<Record<GarmentKind, number>>, rest = 0.1): Record<GarmentKind, number> {
  return Object.fromEntries(GARMENT_KINDS.map((kind) => [kind, best[kind] ?? rest])) as Record<GarmentKind, number>;
}

describe('rankKinds', () => {
  it('najsličnija vrsta je prva, a nudi se GUESS_COUNT vrsta', () => {
    const guesses = rankKinds(similarities({ jeans: 0.3, trousers: 0.27, shorts: 0.2 }));
    expect(guesses.map((g) => g.kind)).toEqual(['jeans', 'trousers', 'shorts']);
    expect(guesses).toHaveLength(GUESS_COUNT);
    expect(guesses[0]?.score).toBeGreaterThan(guesses[1]?.score ?? 1);
  });

  it('ocjene su vjerojatnosti: zbrojene po svim vrstama daju 1', () => {
    const all = rankKinds(similarities({ tshirt: 0.31, shirt: 0.28 }), GARMENT_KINDS.length);
    expect(all).toHaveLength(GARMENT_KINDS.length);
    expect(all.reduce((sum, g) => sum + g.score, 0)).toBeCloseTo(1, 10);
  });

  it('jednake sličnosti daju jednake ocjene, bez NaN-a', () => {
    const guesses = rankKinds(similarities({}), GARMENT_KINDS.length);
    for (const guess of guesses) expect(guess.score).toBeCloseTo(1 / GARMENT_KINDS.length, 10);
  });

  it('broj prijedloga se može zadati', () => {
    expect(rankKinds(similarities({ dress: 0.4 }), 1)).toHaveLength(1);
  });
});

describe('initialKind i suggestedKinds', () => {
  const guesses = rankKinds(similarities({ sneakers: 0.3, shoes: 0.25, boots: 0.2 }));

  it('unaprijed se odabire najvjerojatnija vrsta', () => {
    expect(initialKind(guesses, 'tshirt')).toBe('sneakers');
  });

  it('bez procjene vrijedi zadana vrsta', () => {
    expect(initialKind([], 'tshirt')).toBe('tshirt');
  });

  it('prijedlozi su vrste istim redoslijedom, a bez procjene ih nema', () => {
    expect(suggestedKinds(guesses)).toEqual(['sneakers', 'shoes', 'boots']);
    expect(suggestedKinds([])).toEqual([]);
  });
});
