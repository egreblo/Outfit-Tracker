/**
 * Čista logika ekrana "Slikaj outfit": redci koje korisnik potvrđuje, njihove izmjene
 * i bodovanje koliko je prepoznavanje bilo točno. Bez Reacta, pa se lako testira.
 */
import { SUGGESTION_COUNT, type GarmentPart, type Id, type PartSuggestion, type RankedItem } from '@/domain';

/** Jedan redak na ekranu Potvrda: dio prepoznat na slici (ili ručno dodan komad) i trenutni odabir. */
export interface OutfitEntry {
  key: string;
  /** Dio odjeće prepoznat na slici; null za komad koji je korisnik sam dodao iz ormara. */
  part: GarmentPart | null;
  /** Adresa isječka sa slike (za prikaz), ako postoji. */
  cropUrl: string | null;
  /** Komadi iz ormara od najsličnijeg (prazno ako ih nema ili je komad dodan ručno). */
  candidates: RankedItem[];
  /** Što je prepoznavanje predložilo — služi za mjerenje točnosti. */
  predictedId: Id | null;
  /** Trenutni odabir korisnika. */
  chosenId: Id | null;
  /** Siguran prijedlog ili ga je korisnik već potvrdio. */
  sure: boolean;
  /** Korisnik je komad uklonio iz outfita. */
  dismissed: boolean;
}

export function buildEntries(suggestions: readonly PartSuggestion[], cropUrls: ReadonlyMap<GarmentPart, string>): OutfitEntry[] {
  return suggestions.map((suggestion) => {
    const best = suggestion.candidates[0]?.item.id ?? null;
    return {
      key: suggestion.part,
      part: suggestion.part,
      cropUrl: cropUrls.get(suggestion.part) ?? null,
      candidates: suggestion.candidates,
      predictedId: best,
      chosenId: best,
      sure: suggestion.sure,
      dismissed: false,
    };
  });
}

/** Korisnik je odabrao komad za redak (time ga i potvrđuje). */
export function chooseItem(entries: readonly OutfitEntry[], key: string, itemId: Id): OutfitEntry[] {
  return entries.map((entry) => (entry.key === key ? { ...entry, chosenId: itemId, sure: true, dismissed: false } : entry));
}

/** Uklanja komad iz outfita. Prepoznati redak ostaje zabilježen (za točnost), ručno dodani nestaje. */
export function removeEntry(entries: readonly OutfitEntry[], key: string): OutfitEntry[] {
  return entries.flatMap((entry) => {
    if (entry.key !== key) return [entry];
    return entry.part === null ? [] : [{ ...entry, chosenId: null, dismissed: true }];
  });
}

/** Dodaje komad koji model nije prepoznao (ako već nije u outfitu). */
export function addManual(entries: readonly OutfitEntry[], itemId: Id): OutfitEntry[] {
  if (entries.some((entry) => !entry.dismissed && entry.chosenId === itemId)) return [...entries];
  const entry: OutfitEntry = { key: `ručno-${itemId}`, part: null, cropUrl: null, candidates: [], predictedId: null, chosenId: itemId, sure: true, dismissed: false };
  return [...entries.filter((e) => e.key !== entry.key), entry];
}

export const visibleEntries = (entries: readonly OutfitEntry[]): OutfitEntry[] => entries.filter((entry) => !entry.dismissed);

/** Komadi u konačnom outfitu (bez ponavljanja). */
export function finalItemIds(entries: readonly OutfitEntry[]): Id[] {
  return [...new Set(visibleEntries(entries).flatMap((entry) => (entry.chosenId ? [entry.chosenId] : [])))];
}

/** Koliko je prepoznavanje bilo točno u jednom outfitu. */
export interface RecognitionScore {
  /** Prepoznati dijelovi za koje je u ormaru bilo kandidata. */
  total: number;
  /** Konačni odabir je baš prvi prijedlog. */
  top1: number;
  /** Konačni odabir je među prva tri prijedloga. */
  top3: number;
  /** Komadi koje je korisnik morao dodati jer ih model nije vidio. */
  missed: number;
}

export function scoreEntries(entries: readonly OutfitEntry[]): RecognitionScore {
  const detected = entries.filter((entry) => entry.part !== null && entry.candidates.length > 0);
  const picked = (entry: OutfitEntry) => !entry.dismissed && entry.chosenId !== null;
  return {
    total: detected.length,
    top1: detected.filter((entry) => picked(entry) && entry.chosenId === entry.predictedId).length,
    top3: detected.filter((entry) => picked(entry) && entry.candidates.slice(0, SUGGESTION_COUNT).some((c) => c.item.id === entry.chosenId)).length,
    missed: entries.filter((entry) => entry.part === null && !entry.dismissed).length,
  };
}

/** Zbroj više outfita: "dosad točno X od Y". */
export function sumScores(scores: readonly RecognitionScore[]): RecognitionScore {
  return scores.reduce(
    (sum, score) => ({ total: sum.total + score.total, top1: sum.top1 + score.top1, top3: sum.top3 + score.top3, missed: sum.missed + score.missed }),
    { total: 0, top1: 0, top3: 0, missed: 0 },
  );
}
