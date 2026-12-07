import { describe, expect, it } from 'vitest';
import { GARMENT_KINDS } from '@/domain';
import embeddings from './kindEmbeddings.json';
import { KIND_DESCRIPTIONS, KIND_MODEL_ID, promptsFingerprint } from './kindModel';

describe('kindEmbeddings.json', () => {
  it('otisci odgovaraju trenutnom modelu i opisima', () => {
    expect(embeddings.model).toBe(KIND_MODEL_ID);
    // Ako ovo padne: opisi (ili model) u kindModel.ts su izmijenjeni, pa treba pokrenuti "npm run kind-embeddings".
    expect(embeddings.fingerprint).toBe(promptsFingerprint());
  });

  it('svaka vrsta ima jedan otisak po opisu, a otisci su duljine 1 i iste dimenzije', () => {
    const dimension = embeddings.vectors.tshirt[0]?.length ?? 0;
    expect(dimension).toBeGreaterThan(0);
    for (const kind of GARMENT_KINDS) {
      const vectors = embeddings.vectors[kind];
      expect(vectors, kind).toHaveLength(KIND_DESCRIPTIONS[kind].length);
      for (const vector of vectors) {
        expect(vector, kind).toHaveLength(dimension);
        expect(Math.hypot(...vector), kind).toBeCloseTo(1, 1); // zaokruženo na 3 decimale, pa ne točno 1
      }
    }
  });
});
