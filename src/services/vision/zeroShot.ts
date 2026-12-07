/**
 * Matematika za procjenu vrste: uspoređuje otisak slike s otiscima opisa svake vrste.
 * Čiste funkcije bez modela i preglednika, pa se lako testiraju (vidi zeroShot.test.ts).
 */
import { GARMENT_KINDS, type GarmentKind } from '@/domain';

/** Otisci opisa po vrsti (jedan otisak po opisu), kako ih sprema kindEmbeddings.json. */
export type KindVectors = Readonly<Record<GarmentKind, ReadonlyArray<ReadonlyArray<number>>>>;

/** Isti smjer, duljina 1 (tada je skalarni umnožak jednak kosinusu kuta među otiscima). */
export function normalize(vector: ArrayLike<number>): number[] {
  const values = Array.from(vector);
  const length = Math.hypot(...values);
  return length === 0 ? values : values.map((x) => x / length);
}

function dot(a: ReadonlyArray<number>, b: ReadonlyArray<number>): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += (a[i] ?? 0) * (b[i] ?? 0);
  return sum;
}

/**
 * Koliko je slika slična svakoj vrsti: ocjena vrste je sličnost s njenim NAJBOLJIM opisom
 * (npr. "cipele" su i mokasine i sandale, pa je dovoljno da se slika slaže s jednim od tih opisa).
 */
export function similarityByKind(embedding: ArrayLike<number>, vectors: KindVectors): Record<GarmentKind, number> {
  const image = normalize(embedding);
  const result = {} as Record<GarmentKind, number>;
  for (const kind of GARMENT_KINDS) {
    result[kind] = Math.max(-1, ...vectors[kind].map((text) => dot(image, text)));
  }
  return result;
}
