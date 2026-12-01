/**
 * Dnevnik točnosti prepoznavanja, spremljen samo na ovom uređaju (localStorage).
 * Služi za test: nakon svakog potvrđenog outfita zapiše se koliko je prijedloga bilo točno,
 * a ekran Potvrda prikazuje zbroj ("dosad točno 8 od 11").
 */
import { sumScores, type RecognitionScore } from './outfit';

const KEY = 'ormar.prepoznavanje.v1';
/** Čuva se zadnjih toliko outfita. */
const MAX_ENTRIES = 100;

function isScore(value: unknown): value is RecognitionScore {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return ['total', 'top1', 'top3', 'missed'].every((key) => typeof v[key] === 'number');
}

export function readScores(): RecognitionScore[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter(isScore) : [];
  } catch {
    return []; // privatni način rada ili blokirana pohrana: dnevnik jednostavno ne postoji
  }
}

export function appendScore(score: RecognitionScore): void {
  if (score.total === 0 && score.missed === 0) return;
  try {
    localStorage.setItem(KEY, JSON.stringify([...readScores(), score].slice(-MAX_ENTRIES)));
  } catch {
    /* pohrana nije dostupna — točnost se tada ne bilježi */
  }
}

/** Ukupna točnost iz dnevnika (null dok nema nijednog zapisa). */
export function overallScore(): RecognitionScore | null {
  const scores = readScores();
  return scores.length === 0 ? null : sumScores(scores);
}
