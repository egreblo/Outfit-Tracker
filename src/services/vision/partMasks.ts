/**
 * Maske dijelova odjeće (čista logika nad poljima piksela, bez preglednika).
 * Model za svaki dio vraća masku: 255 = piksel pripada dijelu, 0 = ne pripada.
 */

/** Od ove vrijednosti piksel maske smatra se uključenim. */
const MASK_ON = 128;

/** Maska: jedna vrijednost po pikselu (npr. Uint8ClampedArray ili Uint8Array iz modela). */
export type Mask = ArrayLike<number>;

export interface MaskBounds {
  left: number;
  top: number;
  width: number;
  height: number;
  /** Koliko je piksela uključeno u masku. */
  count: number;
}

/** Spaja maske u jednu: piksel je uključen ako je uključen u bilo kojoj (npr. lijeva + desna cipela). */
export function unionMasks(masks: ReadonlyArray<Mask>): Uint8ClampedArray {
  const first = masks[0];
  if (!first) return new Uint8ClampedArray(0);
  const union = new Uint8ClampedArray(first.length);
  for (const mask of masks) {
    for (let i = 0; i < union.length; i++) {
      if ((mask[i] as number) >= MASK_ON) union[i] = 255;
    }
  }
  return union;
}

/** Najmanji pravokutnik koji obuhvaća uključene piksele; null ako maska nema nijedan. */
export function maskBounds(mask: Mask, width: number, height: number): MaskBounds | null {
  let left = width;
  let top = height;
  let right = -1;
  let bottom = -1;
  let count = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if ((mask[y * width + x] as number) < MASK_ON) continue;
      count++;
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      if (y > bottom) bottom = y;
    }
  }
  return count === 0 ? null : { left, top, width: right - left + 1, height: bottom - top + 1, count };
}

/** RGBA isječak unutar okvira: piksel je neproziran samo ondje gdje je maska uključena. */
export function cutoutRgba(rgba: Uint8ClampedArray, mask: Mask, imageWidth: number, bounds: MaskBounds): Uint8ClampedArray {
  const out = new Uint8ClampedArray(bounds.width * bounds.height * 4);
  for (let y = 0; y < bounds.height; y++) {
    for (let x = 0; x < bounds.width; x++) {
      const source = (bounds.top + y) * imageWidth + bounds.left + x;
      if ((mask[source] as number) < MASK_ON) continue;
      const target = (y * bounds.width + x) * 4;
      out[target] = rgba[source * 4] as number;
      out[target + 1] = rgba[source * 4 + 1] as number;
      out[target + 2] = rgba[source * 4 + 2] as number;
      out[target + 3] = 255;
    }
  }
  return out;
}
