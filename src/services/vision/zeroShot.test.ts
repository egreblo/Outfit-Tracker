import { describe, expect, it } from 'vitest';
import { GARMENT_KINDS, rankKinds, type GarmentKind } from '@/domain';
import { normalize, similarityByKind, type KindVectors } from './zeroShot';

/** Dvodimenzionalni "otisci": svaka vrsta ima jedan opis u zadanom smjeru, ostale gledaju okomito. */
function vectorsWith(directions: Partial<Record<GarmentKind, number[][]>>): KindVectors {
  return Object.fromEntries(GARMENT_KINDS.map((kind) => [kind, directions[kind] ?? [[0, -1]]])) as unknown as KindVectors;
}

describe('normalize', () => {
  it('daje vektor duljine 1 istog smjera', () => {
    const unit = normalize([3, 4]);
    expect(unit[0]).toBeCloseTo(0.6, 10);
    expect(unit[1]).toBeCloseTo(0.8, 10);
  });

  it('nulti vektor ostaje nepromijenjen (bez dijeljenja nulom)', () => {
    expect(normalize([0, 0])).toEqual([0, 0]);
  });
});

describe('similarityByKind', () => {
  it('slika je najsličnija vrsti čiji opis gleda u istom smjeru', () => {
    const vectors = vectorsWith({ jeans: [[1, 0]], shorts: [[0.6, 0.8]] });
    const similarity = similarityByKind([5, 0], vectors); // duljina otiska slike nije bitna
    expect(similarity.jeans).toBeCloseTo(1, 10);
    expect(similarity.shorts).toBeCloseTo(0.6, 10);
    expect(similarity.tshirt).toBeCloseTo(0, 10);
  });

  it('vrsta se ocjenjuje po najboljem opisu, ne po prosjeku', () => {
    // "shoes" ima dva posve različita opisa (npr. mokasine i sandale): slika slična jednom je dovoljna
    const vectors = vectorsWith({ shoes: [[1, 0], [0, 1]] });
    expect(similarityByKind([1, 0], vectors).shoes).toBeCloseTo(1, 10);
    expect(similarityByKind([0, 1], vectors).shoes).toBeCloseTo(1, 10);
  });

  it('zajedno s rankKinds daje procjenu: najbolja vrsta prva', () => {
    const vectors = vectorsWith({ jeans: [[1, 0]], trousers: [[0.9, 0.436]], skirt: [[0, 1]] });
    const guesses = rankKinds(similarityByKind([1, 0], vectors));
    expect(guesses.map((g) => g.kind).slice(0, 2)).toEqual(['jeans', 'trousers']);
  });
});
