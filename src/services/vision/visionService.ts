/**
 * VisionService: implementacija porta iz domene.
 *  - dominantColor: canvas + k-means (bez ML modela, brzo)
 *  - removeBackground: ML model u Web Workeru (lijeno se pokreće pri prvom korištenju)
 *  - detectGarments: ML model (segmentacija odjeće) u zasebnom Web Workeru
 *  - guessKinds: ML model (CLIP) u zasebnom Web Workeru; ako ne uspije, vraća prazan popis
 *  - thumbnail: sličica za popise (canvas, bez ML-a)
 * Ako uklanjanje pozadine ne uspije (nema mreže za preuzimanje modela, nepodržan preglednik…),
 * vraća se izvorna slika — spremanje komada zbog toga nikad ne smije pasti. Prepoznavanje odjeće,
 * naprotiv, javlja grešku, jer bez njega nema rezultata koji bi se mogao prikazati.
 */
import { nearestColorName, type ColorSample, type DetectedGarment, type KindGuess, type VisionService } from '@/domain';
import { dominantColorHex } from './colorMath';
import { downscale, flattenOnSquare, sampleImageData, thumbnail, trimTransparent } from './imageUtils';
import { createWorkerClient } from './workerClient';

/** Dulja stranica slike koju šaljemo modelu za uklanjanje pozadine (manje = brže). */
const MODEL_INPUT_MAX_SIDE = 1024;
/** Dulja stranica slike osobe za prepoznavanje odjeće (veća slika samo troši memoriju). */
const OUTFIT_MAX_SIDE = 640;
/** Stranica kvadratne slike koju model za procjenu vrste očekuje. */
const KIND_INPUT_SIDE = 256;

export function createVisionService(): VisionService {
  // `new Worker(new URL(…))` mora biti doslovno ovdje da ga Vite ugradi u build.
  const backgroundRemoval = createWorkerClient<{ image: Blob }, Blob>(
    () => new Worker(new URL('./backgroundRemoval.worker.ts', import.meta.url), { type: 'module' }),
  );
  const garmentDetection = createWorkerClient<{ image: Blob }, DetectedGarment[]>(
    () => new Worker(new URL('./garmentDetection.worker.ts', import.meta.url), { type: 'module' }),
  );
  const kindGuess = createWorkerClient<{ image: Blob }, KindGuess[]>(
    () => new Worker(new URL('./kindGuess.worker.ts', import.meta.url), { type: 'module' }),
  );

  return {
    async removeBackground(image, onProgress) {
      try {
        const prepared = await downscale(image, MODEL_INPUT_MAX_SIDE);
        const cutout = await backgroundRemoval.run({ image: prepared }, onProgress);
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

    async guessKinds(image, onProgress) {
      try {
        const prepared = await flattenOnSquare(image, KIND_INPUT_SIDE);
        return await kindGuess.run({ image: prepared }, onProgress);
      } catch (error) {
        console.warn('Procjena vrste nije uspjela, vrsta se bira ručno.', error);
        return [];
      }
    },

    thumbnail,

    async detectGarments(photo, onProgress) {
      const prepared = await downscale(photo, OUTFIT_MAX_SIDE);
      const garments = await garmentDetection.run({ image: prepared }, onProgress);
      return { photo: prepared, garments };
    },
  };
}
