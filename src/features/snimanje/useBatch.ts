/**
 * Skupni unos u Reactu: povezuje čisto stanje iz batch.ts s modelima (uklanjanje pozadine, boja,
 * procjena vrste) i s privremenim adresama slika. Pravila su u batch.ts, a ovdje je samo ono što ne može
 * biti čisto: redoslijed obrade, otkazivanje i oslobađanje adresa.
 *
 * Obrada se pokreće iz klika ("Obradi slike"), a ne iz efekta, pa se u razvojnom načinu rada
 * (React StrictMode dvaput pokreće efekte) ne bi pokrenula dvaput.
 */
import { useEffect, useRef, useState } from 'react';
import type { ColorSample } from '@/domain';
import { useServices } from '@/queries';
import {
  addEntries,
  batchProgress,
  batchStage,
  currentEntry,
  emptyBatch,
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
  type BatchEntry,
  type EntryOutcome,
} from './batch';

/** Dulja stranica sličice u pregledu odabranih slika (dovoljno oštra i za zaslone s visokom gustoćom piksela). */
const THUMBNAIL_SIDE = 320;

/** Ono što živi uz ekran, a nije dio prikaza: mijenja se bez ponovnog crtanja. */
interface Session {
  /** Povećava se kad se skupni unos prekine; rezultati starije obrade se tada zanemaruju. */
  epoch: number;
  /** Privremene adrese slika koje treba osloboditi. */
  urls: Set<string>;
  /** Jedini izvor istine o stanju. React stanje `batch` je njegova kopija koja pokreće ponovno crtanje. */
  batch: Batch;
}

/** Prekida obradu u tijeku i oslobađa sve privremene adrese. */
function release(session: Session) {
  session.epoch += 1;
  session.urls.forEach((url) => URL.revokeObjectURL(url));
  session.urls.clear();
}

export function useBatch() {
  const { vision } = useServices();
  const session = useRef<Session>({ epoch: 0, urls: new Set(), batch: emptyBatch() });
  const [batch, setBatch] = useState<Batch>(emptyBatch);
  /** Napredak preuzimanja modela (samo prvi put), 0–100; null kad se ništa ne preuzima. */
  const [download, setDownload] = useState<number | null>(null);

  // Odlaskom s ekrana prekida se obrada i oslobađaju adrese slika.
  useEffect(() => {
    const own = session.current;
    return () => release(own);
  }, []);

  function change(update: (current: Batch) => Batch) {
    const own = session.current;
    own.batch = update(own.batch);
    setBatch(own.batch);
  }

  /** Bilježi adresu da se kasnije oslobodi. */
  function track(url: string): string {
    session.current.urls.add(url);
    return url;
  }

  /** Sličice se izrađuju jedna po jedna (veliku fotografiju je skupo dekodirati, a ima ih mnogo). */
  async function makeThumbnails(entries: readonly BatchEntry[], epoch: number) {
    const own = session.current;
    for (const { id, file } of entries) {
      try {
        const thumbnail = await vision.thumbnail(file, THUMBNAIL_SIDE);
        if (own.epoch !== epoch) return;
        if (!hasEntry(own.batch, id)) continue; // slika je u međuvremenu uklonjena
        const url = track(URL.createObjectURL(thumbnail));
        change((current) => setThumbnail(current, id, url));
      } catch {
        // Bez sličice: u pregledu se prikazuje rezervna oznaka. Obrada će javiti ako je slika neispravna.
      }
    }
  }

  /** Jedna slika: uklanjanje pozadine, boja i procjena vrste. Nikad ne baca grešku. */
  async function processEntry(entry: BatchEntry, epoch: number) {
    const own = session.current;
    change((current) => markProcessing(current, entry.id));
    setDownload(null);
    const report = (percent: number) => {
      if (own.epoch === epoch) setDownload(percent);
    };
    try {
      const cutout = await vision.removeBackground(entry.file, report);
      const color = await vision.dominantColor(cutout);
      const guesses = await vision.guessKinds(cutout, report);
      if (own.epoch !== epoch) return;
      const url = track(URL.createObjectURL(cutout));
      change((current) => markReady(current, entry.id, { blob: cutout, url, color, backgroundRemoved: cutout !== entry.file, guesses }));
    } catch (error) {
      console.warn('Slika iz skupnog unosa nije obrađena.', error);
      if (own.epoch === epoch) change((current) => markFailed(current, entry.id));
    } finally {
      if (own.epoch === epoch) setDownload(null);
    }
  }

  /** Obrađuje slike redom dok ih ima. Svaki prolaz odmah označi sliku kao "u obradi", pa petlja uvijek napreduje. */
  async function processQueue(epoch: number) {
    const own = session.current;
    while (own.epoch === epoch) {
      const entry = nextToProcess(own.batch);
      if (!entry) return;
      await processEntry(entry, epoch);
    }
  }

  /** Dodaje odabrane slike u pregled (i izrađuje njihove sličice). */
  function add(files: readonly Blob[]) {
    if (files.length === 0) return; // (slice(-0) bi vratio sve slike)
    const own = session.current;
    change((current) => addEntries(current, files));
    void makeThumbnails(own.batch.entries.slice(-files.length), own.epoch);
  }

  /** Uklanja sliku iz pregleda. */
  function remove(id: number) {
    const own = session.current;
    const url = own.batch.entries.find((entry) => entry.id === id)?.thumbUrl;
    if (url) {
      URL.revokeObjectURL(url);
      own.urls.delete(url);
    }
    change((current) => removeEntry(current, id));
  }

  /** "Obradi slike": pokreće obradu svih slika, jedne po jedne. */
  function start() {
    const own = session.current;
    if (own.batch.started) return;
    change(startBatch);
    void processQueue(own.epoch);
  }

  /** Korisnik je sliku riješio (spremio ili preskočio); prikaz prelazi na sljedeću. */
  function finish(id: number, outcome: EntryOutcome) {
    change((current) => markOutcome(current, id, outcome));
  }

  /**
   * Korisnik je ručno uredio sliku (obrisao ostatke pozadine): nova slika zamjenjuje staru, a boja se prepoznaje
   * iznova. Vraća novu boju da čarobnjak može ažurirati nacrt ako je korisnik nije sam birao.
   */
  async function editPhoto(id: number, blob: Blob): Promise<ColorSample> {
    const own = session.current;
    const epoch = own.epoch;
    const color = await vision.dominantColor(blob);
    if (own.epoch !== epoch || !hasEntry(own.batch, id)) return color; // skupni unos je u međuvremenu prekinut
    const previous = own.batch.entries.find((entry) => entry.id === id)?.result?.url;
    const url = track(URL.createObjectURL(blob));
    change((current) => replacePhoto(current, id, { blob, url, color }));
    if (previous) {
      URL.revokeObjectURL(previous);
      own.urls.delete(previous);
    }
    return color;
  }

  /** Prekida skupni unos i vraća ekran na običnu kameru. */
  function reset() {
    const own = session.current;
    release(own);
    own.batch = emptyBatch();
    setBatch(own.batch);
    setDownload(null);
  }

  return {
    entries: batch.entries,
    stage: batchStage(batch),
    progress: batchProgress(batch),
    /** Slika na kojoj je korisnik (null kad su sve riješene). */
    current: currentEntry(batch),
    download,
    add,
    remove,
    start,
    finish,
    editPhoto,
    reset,
  };
}

export type BatchController = ReturnType<typeof useBatch>;
