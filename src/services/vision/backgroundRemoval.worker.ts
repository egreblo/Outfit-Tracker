/**
 * Web Worker za uklanjanje pozadine (strojno učenje u pregledniku).
 *
 * Zašto worker: model je težak i računanje bi "zamrznulo" sučelje na glavnoj niti.
 * Model se preuzima s Hugging Face-a pri PRVOM korištenju i sprema u Cache API
 * preglednika (kasnije radi i bez mreže).
 *
 * Napomena o licenci: RMBG-1.4 (BRIA) je za nekomercijalnu upotrebu (CC BY-NC 4.0).
 * Za komercijalni proizvod zamijeni MODEL_ID drugim modelom ili uzmi licencu.
 */
import { env, pipeline, RawImage } from '@huggingface/transformers';

/** Jedina točka u kojoj se bira model. */
const MODEL_ID = 'briaai/RMBG-1.4';

env.allowLocalModels = false; // modele uvijek vuci s Hugging Face-a (i pamti u Cache API)

export type WorkerRequest = { id: number; image: Blob };
export type WorkerResponse =
  | { id: number; type: 'progress'; percent: number }
  | { id: number; type: 'done'; image: Blob }
  | { id: number; type: 'error'; message: string };

type Segmenter = (image: RawImage) => Promise<RawImage>;

let segmenterPromise: Promise<Segmenter> | null = null;
let currentRequestId = 0;

/** Preuzimanje modela javlja napredak po datotekama; ovdje ga zbrajamo u jedan postotak. */
const downloads = new Map<string, { loaded: number; total: number }>();

function reply(message: WorkerResponse) {
  self.postMessage(message);
}

function getSegmenter(): Promise<Segmenter> {
  if (!segmenterPromise) {
    segmenterPromise = (
      pipeline('background-removal', MODEL_ID, {
        dtype: 'q8', // kvantizirani model (manji, ~44 MB)
        progress_callback: (info: { status: string; file?: string; loaded?: number; total?: number }) => {
          if (info.status !== 'progress' || !info.file || !info.total) return;
          downloads.set(info.file, { loaded: info.loaded ?? 0, total: info.total });
          const loaded = [...downloads.values()].reduce((s, d) => s + d.loaded, 0);
          const total = [...downloads.values()].reduce((s, d) => s + d.total, 0);
          reply({ id: currentRequestId, type: 'progress', percent: Math.round((loaded / total) * 100) });
        },
      }) as unknown as Promise<Segmenter>
    ).catch((error) => {
      segmenterPromise = null; // sljedeći pokušaj neka krene ispočetka
      throw error;
    });
  }
  return segmenterPromise;
}

async function rawToBlob(image: RawImage): Promise<Blob> {
  const rgba = image.channels === 4 ? image : image.rgba();
  const canvas = new OffscreenCanvas(rgba.width, rgba.height);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas nije dostupan u workeru.');
  ctx.putImageData(new ImageData(new Uint8ClampedArray(rgba.data), rgba.width, rgba.height), 0, 0);
  return canvas.convertToBlob({ type: 'image/webp', quality: 0.9 });
}

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const { id, image } = event.data;
  currentRequestId = id;
  try {
    const segmenter = await getSegmenter();
    const input = await RawImage.fromBlob(image);
    const output = await segmenter(input);
    reply({ id, type: 'done', image: await rawToBlob(output) });
  } catch (error) {
    reply({ id, type: 'error', message: error instanceof Error ? error.message : String(error) });
  }
};
