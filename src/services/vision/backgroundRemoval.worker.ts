/**
 * Web Worker za uklanjanje pozadine (strojno učenje u pregledniku).
 *
 * Zašto worker: model je težak i računanje bi "zamrznulo" sučelje na glavnoj niti.
 * Model se preuzima s Hugging Face-a pri PRVOM korištenju i sprema u Cache API
 * preglednika (kasnije radi i bez mreže).
 *
 * Zašto AutoModel + AutoProcessor, a ne pipeline('background-removal'): u config.json
 * modela RMBG-1.4 piše neobičan `model_type`, pa ga pipeline odbija ("Unsupported model type").
 * Ovako ga učitava i sama kartica modela: kao "custom" model uz ručno zadanu pripremu slike.
 *
 * Napomena o licenci: RMBG-1.4 (BRIA) je za nekomercijalnu upotrebu (CC BY-NC 4.0).
 * Za komercijalni proizvod zamijeni MODEL_ID drugim modelom ili uzmi licencu.
 */
import { AutoModel, AutoProcessor, RawImage, env, type ProgressInfo } from '@huggingface/transformers';

/** Jedina točka u kojoj se bira model. */
const MODEL_ID = 'briaai/RMBG-1.4';

/** Priprema slike koju model očekuje (preuzeto iz kartice modela): ulaz 1024×1024, vrijednosti od -0.5 do 0.5. */
const PREPROCESSOR_CONFIG = {
  do_normalize: true,
  do_pad: false,
  do_rescale: true,
  do_resize: true,
  image_mean: [0.5, 0.5, 0.5],
  feature_extractor_type: 'ImageFeatureExtractor',
  image_std: [1, 1, 1],
  resample: 2,
  rescale_factor: 0.00392156862745098,
  size: { width: 1024, height: 1024 },
};

env.allowLocalModels = false; // modele uvijek vuci s Hugging Face-a (i pamti u Cache API)

export type WorkerRequest = { id: number; image: Blob };
export type WorkerResponse =
  | { id: number; type: 'progress'; percent: number }
  | { id: number; type: 'done'; image: Blob }
  | { id: number; type: 'error'; message: string };

type Segmenter = (image: RawImage) => Promise<RawImage>;

let segmenterPromise: Promise<Segmenter> | null = null;
let currentRequestId = 0;

function reply(message: WorkerResponse) {
  self.postMessage(message);
}

/** Preuzimanje modela javlja zbirni napredak (0–100) kroz događaj "progress_total". */
function reportProgress(info: ProgressInfo) {
  if (info.status === 'progress_total') reply({ id: currentRequestId, type: 'progress', percent: Math.round(info.progress) });
}

/** Tip postavki modela (paket ne izvozi vlastiti tip za `config`, a kartica modela šalje samo `model_type`). */
type ModelConfig = NonNullable<Parameters<typeof AutoModel.from_pretrained>[1]>['config'];

async function loadSegmenter(): Promise<Segmenter> {
  const model = await AutoModel.from_pretrained(MODEL_ID, {
    config: { model_type: 'custom' } as unknown as ModelConfig,
    dtype: 'q8', // kvantizirani model (manji, ~44 MB)
    progress_callback: reportProgress,
  });
  const processor = await AutoProcessor.from_pretrained(MODEL_ID, { config: PREPROCESSOR_CONFIG });

  return async (image) => {
    const { pixel_values } = await processor(image);
    const outputs = await model({ input: pixel_values });
    const alpha = outputs.output ?? Object.values(outputs)[0];
    // Izlaz je maska (0–1) veličine ulaza modela; pretvori je u 8-bitnu i vrati na veličinu slike.
    const [height = 0, width = 0] = alpha.dims.slice(-2) as number[];
    const values = alpha.data as Float32Array;
    const bytes = new Uint8ClampedArray(width * height);
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.round((values[i] ?? 0) * 255);
    const mask = await new RawImage(bytes, width, height, 1).resize(image.width, image.height);
    return image.clone().putAlpha(mask);
  };
}

function getSegmenter(): Promise<Segmenter> {
  segmenterPromise ??= loadSegmenter().catch((error: unknown) => {
    segmenterPromise = null; // sljedeći pokušaj neka krene ispočetka
    throw error;
  });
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
