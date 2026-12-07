/**
 * Web Worker za procjenu vrste komada sa slike (strojno učenje u pregledniku).
 *
 * Model MobileCLIP slici pridruži "otisak" (vektor brojeva). Usporedbom s unaprijed izračunanim
 * otiscima opisa vrsta (kindEmbeddings.json) vidi se koja se vrsta najbolje slaže sa slikom.
 * Što se pita i kako: kindModel.ts. Sama usporedba je čista logika u zeroShot.ts i domain/kindGuess.ts.
 *
 * Model za slike (~43 MB) se preuzima s Hugging Face-a pri PRVOM korištenju i sprema u Cache API preglednika.
 * Napomena: kvantizirana (q8) inačica ovog modela daje besmislene otiske, zato se koristi puna preciznost (fp32).
 * Licenca modela je označena kao "other" (Apple, istraživanje i nekomercijalna upotreba): za komercijalni
 * proizvod zamijeni KIND_MODEL_ID (vidi kindModel.ts).
 */
import { AutoProcessor, CLIPVisionModelWithProjection, RawImage, env, type ProgressInfo } from '@huggingface/transformers';
import { rankKinds, type KindGuess } from '@/domain';
import embeddings from './kindEmbeddings.json';
import { KIND_MODEL_ID } from './kindModel';
import type { WorkerReply, WorkerRequest } from './workerClient';
import { similarityByKind } from './zeroShot';

env.allowLocalModels = false; // modele uvijek vuci s Hugging Face-a (i pamti u Cache API)

type Request = WorkerRequest<{ image: Blob }>;
type Reply = WorkerReply<KindGuess[]>;

interface Loaded {
  processor: Awaited<ReturnType<typeof AutoProcessor.from_pretrained>>;
  model: Awaited<ReturnType<typeof CLIPVisionModelWithProjection.from_pretrained>>;
}

let loadedPromise: Promise<Loaded> | null = null;
let currentRequestId = 0;

function reply(message: Reply) {
  self.postMessage(message);
}

/** Preuzimanje modela javlja zbirni napredak (0–100) kroz događaj "progress_total". */
function reportProgress(info: ProgressInfo) {
  if (info.status === 'progress_total') reply({ id: currentRequestId, type: 'progress', percent: Math.round(info.progress) });
}

function load(): Promise<Loaded> {
  loadedPromise ??= Promise.all([
    AutoProcessor.from_pretrained(KIND_MODEL_ID),
    CLIPVisionModelWithProjection.from_pretrained(KIND_MODEL_ID, { dtype: 'fp32', progress_callback: reportProgress }),
  ])
    .then(([processor, model]) => ({ processor, model }))
    .catch((error: unknown) => {
      loadedPromise = null; // sljedeći pokušaj neka krene ispočetka
      throw error;
    });
  return loadedPromise;
}

async function guess(image: Blob): Promise<KindGuess[]> {
  const { processor, model } = await load();
  const inputs = await processor(await RawImage.fromBlob(image));
  const { image_embeds } = await model(inputs);
  const [embedding] = image_embeds.tolist() as number[][];
  if (!embedding) throw new Error('Model nije vratio otisak slike.');
  return rankKinds(similarityByKind(embedding, embeddings.vectors));
}

self.onmessage = async (event: MessageEvent<Request>) => {
  const { id, image } = event.data;
  currentRequestId = id;
  try {
    reply({ id, type: 'done', result: await guess(image) });
  } catch (error) {
    reply({ id, type: 'error', message: error instanceof Error ? error.message : String(error) });
  }
};
