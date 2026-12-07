/**
 * Skupni unos: više slika iz galerije odjednom. Ovdje je samo čista logika stanja (bez Reacta i bez
 * modela), pa se lako testira — vidi batch.test.ts. Povezivanje s Reactom i modelima je u useBatch.ts.
 *
 * Život jedne slike:
 *   queued (čeka) → processing (obrađuje se) → ready (spremna za unos podataka) ili failed
 * a kad je korisnik riješi: outcome = saved (spremljena) ili skipped (preskočena).
 *
 * Obrada ide u pozadini, jedna slika po jedna, a korisnik slike prolazi redom. Prva slika je zato
 * dostupna čim je obrađena, a ne tek kad su obrađene sve.
 *
 * Sve funkcije vraćaju novo stanje i ne mijenjaju staro.
 */
import type { ColorSample, KindGuess } from '@/domain';

export type EntryStatus = 'queued' | 'processing' | 'ready' | 'failed';
export type EntryOutcome = 'saved' | 'skipped';

/** Što je obrada dala za jednu sliku. */
export interface EntryResult {
  /** Komad bez pozadine (ili izvorna slika, ako uklanjanje pozadine nije uspjelo). */
  blob: Blob;
  /** Privremena adresa te slike za prikaz. */
  url: string;
  color: ColorSample;
  backgroundRemoved: boolean;
  /** Procjena vrste, od najvjerojatnije (prazno ako procjena nije uspjela). */
  guesses: KindGuess[];
}

export interface BatchEntry {
  /** Jedinstven u cijelom skupnom unosu; ne ponavlja se ni nakon uklanjanja slika. */
  id: number;
  /** Izvorna fotografija iz galerije. */
  file: Blob;
  /** Privremena adresa male sličice za pregled (null dok se ne izradi). */
  thumbUrl: string | null;
  status: EntryStatus;
  result: EntryResult | null;
  /** Što je korisnik napravio sa slikom (null = još je nije riješio). */
  outcome: EntryOutcome | null;
}

export interface Batch {
  entries: BatchEntry[];
  /** Je li obrada pokrenuta ("Obradi slike"). Do tada je to samo pregled odabranih slika. */
  started: boolean;
  /** Broj koji dobiva sljedeća dodana slika. */
  nextId: number;
}

export function emptyBatch(): Batch {
  return { entries: [], started: false, nextId: 1 };
}

/** Dodaje slike na kraj popisa; sve čekaju na obradu. */
export function addEntries(batch: Batch, files: readonly Blob[]): Batch {
  let id = batch.nextId;
  const added = files.map((file): BatchEntry => ({ id: id++, file, thumbUrl: null, status: 'queued', result: null, outcome: null }));
  return { ...batch, entries: [...batch.entries, ...added], nextId: id };
}

export function removeEntry(batch: Batch, id: number): Batch {
  return { ...batch, entries: batch.entries.filter((entry) => entry.id !== id) };
}

export function startBatch(batch: Batch): Batch {
  return { ...batch, started: true };
}

export function hasEntry(batch: Batch, id: number): boolean {
  return batch.entries.some((entry) => entry.id === id);
}

function updateEntry(batch: Batch, id: number, change: (entry: BatchEntry) => BatchEntry): Batch {
  return { ...batch, entries: batch.entries.map((entry) => (entry.id === id ? change(entry) : entry)) };
}

export function setThumbnail(batch: Batch, id: number, thumbUrl: string): Batch {
  return updateEntry(batch, id, (entry) => ({ ...entry, thumbUrl }));
}

export function markProcessing(batch: Batch, id: number): Batch {
  return updateEntry(batch, id, (entry) => ({ ...entry, status: 'processing' }));
}

export function markReady(batch: Batch, id: number, result: EntryResult): Batch {
  return updateEntry(batch, id, (entry) => ({ ...entry, status: 'ready', result }));
}

export function markFailed(batch: Batch, id: number): Batch {
  return updateEntry(batch, id, (entry) => ({ ...entry, status: 'failed' }));
}

/** Nova slika komada nakon ručnog uređivanja (npr. obrisana pozadina). Procjena vrste ostaje, jer je komad isti. */
export interface EditedPhoto {
  blob: Blob;
  url: string;
  color: ColorSample;
}

/** Zamjenjuje sliku obrađene slike uređenom. Ručno uređena slika nema ostataka pozadine, pa vrijedi kao uklonjena pozadina. */
export function replacePhoto(batch: Batch, id: number, photo: EditedPhoto): Batch {
  return updateEntry(batch, id, (entry) => (entry.result ? { ...entry, result: { ...entry.result, ...photo, backgroundRemoved: true } } : entry));
}

/** Korisnik je sliku riješio: spremio je ili preskočio. */
export function markOutcome(batch: Batch, id: number, outcome: EntryOutcome): Batch {
  return updateEntry(batch, id, (entry) => ({ ...entry, outcome }));
}

/** Sljedeća slika za obradu: prva koja čeka, a da je korisnik već nije preskočio. */
export function nextToProcess(batch: Batch): BatchEntry | null {
  return batch.entries.find((entry) => entry.status === 'queued' && entry.outcome === null) ?? null;
}

/** Slika na kojoj je korisnik: prva koju još nije riješio (bez obzira je li već obrađena). */
export function currentEntry(batch: Batch): BatchEntry | null {
  return batch.entries.find((entry) => entry.outcome === null) ?? null;
}

/**
 * Što se prikazuje:
 *  none = nema skupnog unosa (obična kamera), review = pregled odabranih slika prije obrade,
 *  working = obrada i unos podataka, done = sve slike su riješene.
 */
export type BatchStage = 'none' | 'review' | 'working' | 'done';

export function batchStage(batch: Batch): BatchStage {
  if (batch.entries.length === 0) return 'none';
  if (!batch.started) return 'review';
  return batch.entries.every((entry) => entry.outcome !== null) ? 'done' : 'working';
}

export interface BatchProgress {
  total: number;
  saved: number;
  skipped: number;
  /** Riješeno slika (spremljenih ili preskočenih). */
  handled: number;
  /** Obrađeno slika: spremnih, neuspjelih i onih koje je korisnik već riješio. */
  processed: number;
  /** Redni broj slike na kojoj je korisnik (1 do total). */
  position: number;
  /** Koliko ih je ostalo nakon trenutne. */
  remaining: number;
}

export function batchProgress(batch: Batch): BatchProgress {
  const entries = batch.entries;
  const total = entries.length;
  const saved = entries.filter((entry) => entry.outcome === 'saved').length;
  const skipped = entries.filter((entry) => entry.outcome === 'skipped').length;
  const handled = saved + skipped;
  const processed = entries.filter((entry) => entry.outcome !== null || entry.status === 'ready' || entry.status === 'failed').length;
  return { total, saved, skipped, handled, processed, position: Math.min(handled + 1, total), remaining: Math.max(0, total - handled - 1) };
}

/** "Komad 3 od 12 · još 9"; na zadnjem komadu "Komad 12 od 12 · zadnji". */
export function formatBatchCounter({ position, total, remaining }: BatchProgress): string {
  return `Komad ${position} od ${total} · ${remaining > 0 ? `još ${remaining}` : 'zadnji'}`;
}
