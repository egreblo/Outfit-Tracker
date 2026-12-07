/**
 * Procjena vrste komada sa slike: iz sličnosti slike i opisa svake vrste (računa je model u
 * services/vision) izvlači se popis najvjerojatnijih vrsta. Čista logika — sam model je u services.
 */
import { GARMENT_KINDS, type GarmentKind } from './vocabulary';

/** Vjerojatnost da je komad na slici ove vrste. */
export interface KindGuess {
  kind: GarmentKind;
  /** 0–1; zbroj po svim vrstama je 1. */
  score: number;
}

/** Koliko se najvjerojatnijih vrsta nudi korisniku (prva je unaprijed odabrana). */
export const GUESS_COUNT = 3;

/**
 * Sličnosti slike i opisa su kosinusi koji se međusobno razlikuju tek za stotinke. Ovim se faktorom
 * razlike pojačavaju prije pretvorbe u vjerojatnosti (100 je uobičajena vrijednost za CLIP modele).
 */
export const SIMILARITY_SCALE = 100;

/** Sličnost po vrsti -> najvjerojatnije vrste, od najvjerojatnije (softmax nad svim vrstama). */
export function rankKinds(similarity: Readonly<Record<GarmentKind, number>>, count: number = GUESS_COUNT): KindGuess[] {
  const logits = GARMENT_KINDS.map((kind) => similarity[kind] * SIMILARITY_SCALE);
  const top = Math.max(...logits);
  const weights = logits.map((logit) => Math.exp(logit - top));
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  return GARMENT_KINDS.map((kind, i) => ({ kind, score: (weights[i] ?? 0) / total }))
    .sort((a, b) => b.score - a.score)
    .slice(0, count);
}

/** Vrsta koja se unaprijed odabire: najvjerojatnija, a bez procjene zadana (npr. zadnje dodana). */
export function initialKind(guesses: readonly KindGuess[], fallback: GarmentKind): GarmentKind {
  return guesses[0]?.kind ?? fallback;
}

/** Vrste koje se nude kao prijedlog (prazno kad procjene nema). */
export function suggestedKinds(guesses: readonly KindGuess[]): GarmentKind[] {
  return guesses.map((guess) => guess.kind);
}
