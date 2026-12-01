/**
 * Slučajnost s nadzorom: generator prima funkciju "rng" umjesto da zove Math.random,
 * pa je u testovima ponašanje predvidljivo (isti "seed" = isti rezultat).
 */
export type Rng = () => number;

/** Mali, brzi PRNG (mulberry32). Vraća brojeve u [0, 1). */
export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Odabir elementa uz težine (veća težina = veća šansa). */
export function pickWeighted<T>(items: readonly T[], weights: readonly number[], rng: Rng): T | undefined {
  if (items.length === 0) return undefined;
  const total = weights.reduce((sum, w) => sum + Math.max(0, w), 0);
  if (total <= 0) return items[Math.floor(rng() * items.length)];
  let threshold = rng() * total;
  for (let i = 0; i < items.length; i++) {
    threshold -= Math.max(0, weights[i] ?? 0);
    if (threshold <= 0) return items[i];
  }
  return items[items.length - 1];
}
