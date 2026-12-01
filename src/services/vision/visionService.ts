/**
 * VisionService: implementacija porta iz domene.
 *  - dominantColor: canvas + k-means (bez ML modela, brzo)
 *  - removeBackground: ML model u Web Workeru (lijeno se pokreće pri prvom korištenju)
 * Ako ML ne uspije (nema mreže za preuzimanje modela, nepodržan preglednik…),
 * vraća se izvorna slika — spremanje komada zbog toga nikad ne smije pasti.
 */
import { nearestColorName, type ColorSample, type VisionService } from '@/domain';
import { dominantColorHex } from './colorMath';
import { downscale, sampleImageData, trimTransparent } from './imageUtils';
import type { WorkerRequest, WorkerResponse } from './backgroundRemoval.worker';

/** Dulja stranica slike koju šaljemo modelu (manje = brže). */
const MODEL_INPUT_MAX_SIDE = 1024;

export function createVisionService(): VisionService {
  let worker: Worker | null = null;
  let nextId = 1;
  const pending = new Map<number, { resolve: (image: Blob) => void; reject: (error: Error) => void; onProgress?: (percent: number) => void }>();

  function getWorker(): Worker {
    if (worker) return worker;
    worker = new Worker(new URL('./backgroundRemoval.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      const message = event.data;
      const job = pending.get(message.id);
      if (!job) return;
      if (message.type === 'progress') job.onProgress?.(message.percent);
      else if (message.type === 'done') {
        pending.delete(message.id);
        job.resolve(message.image);
      } else {
        pending.delete(message.id);
        job.reject(new Error(message.message));
      }
    };
    worker.onerror = (event) => {
      for (const job of pending.values()) job.reject(new Error(event.message || 'Greška u workeru.'));
      pending.clear();
      worker = null;
    };
    return worker;
  }

  function runInWorker(image: Blob, onProgress?: (percent: number) => void): Promise<Blob> {
    return new Promise((resolve, reject) => {
      const id = nextId++;
      pending.set(id, { resolve, reject, onProgress });
      const request: WorkerRequest = { id, image };
      getWorker().postMessage(request);
    });
  }

  return {
    async removeBackground(image, onProgress) {
      try {
        const prepared = await downscale(image, MODEL_INPUT_MAX_SIDE);
        const cutout = await runInWorker(prepared, onProgress);
        return await trimTransparent(cutout);
      } catch (error) {
        console.warn('Uklanjanje pozadine nije uspjelo, koristi se izvorna slika.', error);
        return image;
      }
    },

    async dominantColor(image): Promise<ColorSample> {
      const { data, width, height } = await sampleImageData(image);
      const hex = dominantColorHex(data, width, height);
      return { hex, name: nearestColorName(hex) };
    },
  };
}
