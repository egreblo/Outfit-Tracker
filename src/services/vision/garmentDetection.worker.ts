/**
 * Web Worker za prepoznavanje odjeće na slici osobe (strojno učenje u pregledniku).
 *
 * Model SegFormer (b2, istrenirana za odjeću) za svaki piksel kaže što je: kapa, gornji dio,
 * hlače, cipela, koža, kosa… Odavde se za svaki dio odjeće izvade površina, dominantne boje
 * i izrezani isječak. Uparivanje s ormarom radi domena (domain/recognition.ts), ne ovaj worker.
 *
 * Model (~28 MB) se preuzima s Hugging Face-a pri PRVOM korištenju i sprema u Cache API preglednika.
 * Napomena o licenci: model je treniran na skupu za parsiranje ljudi (ATR) i označen kao "other";
 * smatraj ga istraživačkim/nekomercijalnim. Za komercijalni proizvod zamijeni MODEL_ID ili provjeri licencu.
 */
import { env, pipeline, RawImage, type ProgressInfo } from '@huggingface/transformers';
import type { DetectedGarment, GarmentPart } from '@/domain';
import { dominantColors } from './colorMath';
import { cutoutRgba, maskBounds, unionMasks, type Mask } from './partMasks';
import type { WorkerReply, WorkerRequest } from './workerClient';

/** Jedina točka u kojoj se bira model. */
const MODEL_ID = 'Xenova/segformer_b2_clothes';

/** Što model zove pojedini dio -> dio outfita u aplikaciji. Ostale oznake (koža, kosa, lice, torba…) se ignoriraju. */
const LABEL_TO_PART: Record<string, GarmentPart> = {
  Hat: 'hat',
  Scarf: 'scarf',
  'Upper-clothes': 'upper',
  Dress: 'dress',
  Belt: 'belt',
  Skirt: 'skirt',
  Pants: 'pants',
  'Left-shoe': 'shoes',
  'Right-shoe': 'shoes',
};

/** Dulja stranica isječka koji se vraća za prikaz (i iz kojeg se računa boja). */
const CROP_MAX_SIDE = 160;

env.allowLocalModels = false; // modele uvijek vuci s Hugging Face-a (i pamti u Cache API)

type Request = WorkerRequest<{ image: Blob }>;
type Reply = WorkerReply<DetectedGarment[]>;
type Segmenter = (image: RawImage) => Promise<Array<{ label: string | null; mask: RawImage }>>;

let segmenterPromise: Promise<Segmenter> | null = null;
let currentRequestId = 0;

function reply(message: Reply) {
  self.postMessage(message);
}

/** Preuzimanje modela javlja zbirni napredak (0–100) kroz događaj "progress_total". */
function reportProgress(info: ProgressInfo) {
  if (info.status === 'progress_total') reply({ id: currentRequestId, type: 'progress', percent: Math.round(info.progress) });
}

function getSegmenter(): Promise<Segmenter> {
  segmenterPromise ??= (
    pipeline('image-segmentation', MODEL_ID, { dtype: 'q8', progress_callback: reportProgress }) as unknown as Promise<Segmenter>
  ).catch((error: unknown) => {
    segmenterPromise = null; // sljedeći pokušaj neka krene ispočetka
    throw error;
  });
  return segmenterPromise;
}

/** RGBA pikseli slike u veličini maski. */
async function readPixels(image: Blob): Promise<ImageData> {
  const bitmap = await createImageBitmap(image);
  const { width, height } = bitmap; // nakon close() bitmap više nema dimenzije
  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas nije dostupan u workeru.');
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();
  return ctx.getImageData(0, 0, width, height);
}

/** Izrezani isječak dijela (smanjen) i njegove dominantne boje. */
async function describeCrop(rgba: Uint8ClampedArray, width: number, height: number): Promise<Pick<DetectedGarment, 'crop' | 'colors'>> {
  const full = new OffscreenCanvas(width, height);
  full.getContext('2d')?.putImageData(new ImageData(rgba as Uint8ClampedArray<ArrayBuffer>, width, height), 0, 0);

  const scale = Math.min(1, CROP_MAX_SIDE / Math.max(width, height));
  const smallWidth = Math.max(1, Math.round(width * scale));
  const smallHeight = Math.max(1, Math.round(height * scale));
  const small = new OffscreenCanvas(smallWidth, smallHeight);
  const ctx = small.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas nije dostupan u workeru.');
  ctx.drawImage(full, 0, 0, smallWidth, smallHeight);

  const pixels = ctx.getImageData(0, 0, smallWidth, smallHeight);
  return {
    colors: dominantColors(pixels.data, smallWidth, smallHeight),
    crop: await small.convertToBlob({ type: 'image/webp', quality: 0.85 }),
  };
}

async function detect(image: Blob): Promise<DetectedGarment[]> {
  const segmenter = await getSegmenter();
  const segments = await segmenter(await RawImage.fromBlob(image));
  const pixels = await readPixels(image);

  // Maske istog dijela (lijeva + desna cipela) spajaju se u jednu.
  const masksByPart = new Map<GarmentPart, Mask[]>();
  for (const segment of segments) {
    const part = segment.label ? LABEL_TO_PART[segment.label] : undefined;
    if (!part) continue;
    if (segment.mask.width !== pixels.width || segment.mask.height !== pixels.height) throw new Error('Maska nije iste veličine kao slika.');
    masksByPart.set(part, [...(masksByPart.get(part) ?? []), segment.mask.data]);
  }

  const garments: DetectedGarment[] = [];
  for (const [part, masks] of masksByPart) {
    const mask = unionMasks(masks);
    const bounds = maskBounds(mask, pixels.width, pixels.height);
    if (!bounds) continue;
    const described = await describeCrop(cutoutRgba(pixels.data, mask, pixels.width, bounds), bounds.width, bounds.height);
    garments.push({ part, area: bounds.count / (pixels.width * pixels.height), ...described });
  }
  return garments;
}

self.onmessage = async (event: MessageEvent<Request>) => {
  const { id, image } = event.data;
  currentRequestId = id;
  try {
    reply({ id, type: 'done', result: await detect(image) });
  } catch (error) {
    reply({ id, type: 'error', message: error instanceof Error ? error.message : String(error) });
  }
};
