import { describe, expect, it } from 'vitest';
import {
  addEntries,
  batchProgress,
  batchStage,
  currentEntry,
  emptyBatch,
  formatBatchCounter,
  hasEntry,
  markFailed,
  markOutcome,
  markProcessing,
  markReady,
  nextToProcess,
  removeEntry,
  replacePhoto,
  setThumbnail,
  startBatch,
  type Batch,
  type EntryResult,
} from './batch';

const photo = () => new Blob(['x']);

/** Skupni unos s `count` slika u pregledu (obrada još nije pokrenuta). */
function batchOf(count: number): Batch {
  return addEntries(emptyBatch(), Array.from({ length: count }, photo));
}

const result: EntryResult = {
  blob: photo(),
  url: 'blob:cutout',
  color: { name: 'white', hex: '#ffffff' },
  backgroundRemoved: true,
  guesses: [{ kind: 'tshirt', score: 0.9 }],
};

describe('batch', () => {
  it('addEntries dodaje slike na kraj, a brojevi se ne ponavljaju ni nakon uklanjanja', () => {
    const first = batchOf(3);
    expect(first.entries.map((entry) => entry.id)).toEqual([1, 2, 3]);
    expect(first.entries.every((entry) => entry.status === 'queued' && entry.outcome === null && entry.result === null)).toBe(true);

    const more = addEntries(removeEntry(first, 3), [photo()]);
    expect(more.entries.map((entry) => entry.id)).toEqual([1, 2, 4]);
  });

  it('batchStage prati tijek: nema, pregled, rad, gotovo', () => {
    expect(batchStage(emptyBatch())).toBe('none');

    const review = batchOf(2);
    expect(batchStage(review)).toBe('review');

    const working = startBatch(review);
    expect(batchStage(working)).toBe('working');
    expect(batchStage(markOutcome(working, 1, 'saved'))).toBe('working');
    expect(batchStage(markOutcome(markOutcome(working, 1, 'saved'), 2, 'skipped'))).toBe('done');
  });

  it('uklanjanje svih slika u pregledu vraća na obični ekran', () => {
    expect(batchStage(removeEntry(removeEntry(batchOf(2), 1), 2))).toBe('none');
  });

  it('nextToProcess vraća prvu sliku koja čeka i preskače one koje je korisnik već riješio', () => {
    let batch = startBatch(batchOf(3));
    expect(nextToProcess(batch)?.id).toBe(1);

    batch = markOutcome(batch, 1, 'skipped'); // preskočena prije obrade
    expect(nextToProcess(batch)?.id).toBe(2);

    batch = markProcessing(batch, 2);
    expect(nextToProcess(batch)?.id).toBe(3);

    batch = markReady(markProcessing(batch, 3), 3, result);
    expect(nextToProcess(batch)).toBeNull();
  });

  it('currentEntry je prva slika koju korisnik nije riješio, obrađena ili ne', () => {
    let batch = startBatch(batchOf(3));
    expect(currentEntry(batch)?.id).toBe(1);

    batch = markOutcome(markReady(batch, 1, result), 1, 'saved');
    expect(currentEntry(batch)?.id).toBe(2);
    expect(currentEntry(batch)?.status).toBe('queued');

    expect(currentEntry(markOutcome(markOutcome(markOutcome(batch, 2, 'skipped'), 3, 'skipped'), 1, 'saved'))).toBeNull();
  });

  it('markReady i markFailed mijenjaju samo svoju sliku i ne diraju staro stanje', () => {
    const before = startBatch(batchOf(2));
    const after = markReady(before, 2, result);
    expect(before.entries[1]?.status).toBe('queued');
    expect(after.entries[0]?.status).toBe('queued');
    expect(after.entries[1]).toMatchObject({ status: 'ready', result });

    expect(markFailed(after, 1).entries[0]?.status).toBe('failed');
  });

  it('replacePhoto mijenja sliku i boju obrađene slike, a procjena vrste ostaje', () => {
    const ready = markReady(startBatch(batchOf(2)), 1, { ...result, backgroundRemoved: false });
    const edited = { blob: photo(), url: 'blob:edited', color: { name: 'blue' as const, hex: '#3E5F8A' } };

    const after = replacePhoto(ready, 1, edited);
    expect(after.entries[0]?.result).toMatchObject({ url: 'blob:edited', color: edited.color, backgroundRemoved: true, guesses: result.guesses });
    expect(after.entries[0]?.status).toBe('ready');
    expect(ready.entries[0]?.result?.url).toBe('blob:cutout'); // staro stanje je netaknuto
  });

  it('replacePhoto ne dira slike koje nisu obrađene ni druge slike', () => {
    const batch = markReady(startBatch(batchOf(2)), 1, result);
    const edited = { blob: photo(), url: 'blob:edited', color: result.color };
    // slika 2 još nema rezultat: nema što zamijeniti
    expect(replacePhoto(batch, 2, edited).entries[1]?.result).toBeNull();
    // zamjena slike 2 ne dira sliku 1
    expect(replacePhoto(batch, 2, edited).entries[0]?.result?.url).toBe('blob:cutout');
  });

  it('setThumbnail i hasEntry', () => {
    const batch = setThumbnail(batchOf(2), 2, 'blob:thumb');
    expect(batch.entries[1]?.thumbUrl).toBe('blob:thumb');
    expect(batch.entries[0]?.thumbUrl).toBeNull();
    expect(hasEntry(batch, 2)).toBe(true);
    expect(hasEntry(removeEntry(batch, 2), 2)).toBe(false);
  });

  it('batchProgress broji spremljene, preskočene, obrađene i preostale', () => {
    let batch = startBatch(batchOf(5));
    batch = markOutcome(markReady(batch, 1, result), 1, 'saved');
    batch = markOutcome(markFailed(batch, 2), 2, 'skipped');
    batch = markReady(batch, 3, result);
    batch = markProcessing(batch, 4);

    expect(batchProgress(batch)).toEqual({ total: 5, saved: 1, skipped: 1, handled: 2, processed: 3, position: 3, remaining: 2 });
  });

  it('na zadnjoj slici nema preostalih, a kad je sve riješeno položaj ostaje na zadnjoj', () => {
    let batch = startBatch(batchOf(2));
    batch = markOutcome(batch, 1, 'saved');
    expect(batchProgress(batch)).toMatchObject({ position: 2, remaining: 0 });

    batch = markOutcome(batch, 2, 'saved');
    expect(batchProgress(batch)).toMatchObject({ handled: 2, position: 2, remaining: 0 });
  });

  it('formatBatchCounter', () => {
    const batch = startBatch(batchOf(12));
    expect(formatBatchCounter(batchProgress(batch))).toBe('Komad 1 od 12 · još 11');

    const last = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].reduce((b, id) => markOutcome(b, id, 'saved'), batch);
    expect(formatBatchCounter(batchProgress(last))).toBe('Komad 12 od 12 · zadnji');
  });
});
