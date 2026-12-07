/**
 * Pomoćne funkcije za slike u pregledniku (canvas): smanjivanje, rezanje prozirnih rubova.
 * Ovo je "prljavi" kod (ovisi o DOM-u), zato je odvojen od čiste matematike u colorMath.ts.
 */

function createCanvas(width: number, height: number): OffscreenCanvas {
  return new OffscreenCanvas(width, height);
}

async function decode(blob: Blob): Promise<ImageBitmap> {
  return createImageBitmap(blob);
}

async function toBlob(canvas: OffscreenCanvas, type = 'image/webp', quality = 0.9): Promise<Blob> {
  return canvas.convertToBlob({ type, quality });
}

/** Smanjuje sliku tako da dulja stranica nije veća od `maxSide` (čuva omjer). */
export async function downscale(blob: Blob, maxSide: number): Promise<Blob> {
  const bitmap = await decode(blob);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  if (scale === 1) {
    bitmap.close();
    return blob;
  }
  const canvas = createCanvas(Math.round(bitmap.width * scale), Math.round(bitmap.height * scale));
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return toBlob(canvas);
}

/**
 * Mala sličica za popise. Veliku fotografiju se dekodira već smanjenu (štedi memoriju kad ih je
 * mnogo), a neki preglednici zanemaruju tu mogućnost, pa se po potrebi smanjuje i ručno.
 */
export async function thumbnail(blob: Blob, maxSide: number): Promise<Blob> {
  const bitmap = await createImageBitmap(blob, { resizeWidth: maxSide, resizeQuality: 'medium' });
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = createCanvas(Math.max(1, Math.round(bitmap.width * scale)), Math.max(1, Math.round(bitmap.height * scale)));
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return toBlob(canvas, 'image/webp', 0.8);
}

/**
 * Stavlja sliku (npr. izrezak komada s prozirnom pozadinom) na kvadratnu podlogu jednolike boje, bez
 * rezanja. Model za procjenu vrste tako vidi cijeli komad, a ne ono što je ostalo "ispod" prozirnih piksela.
 * Mali razmak oko komada oponaša fotografije proizvoda na kojima je model učio.
 */
export async function flattenOnSquare(blob: Blob, side: number, background = '#c8c8c8'): Promise<Blob> {
  const bitmap = await decode(blob);
  const canvas = createCanvas(side, side);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    bitmap.close();
    return blob;
  }
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, side, side);
  const scale = (side * 0.92) / Math.max(bitmap.width, bitmap.height);
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  ctx.drawImage(bitmap, Math.round((side - width) / 2), Math.round((side - height) / 2), width, height);
  bitmap.close();
  return toBlob(canvas, 'image/png');
}

/** Podaci o pikselima smanjene slike (za izračun boje). */
export async function sampleImageData(blob: Blob, side = 64): Promise<ImageData> {
  const bitmap = await decode(blob);
  const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas nije dostupan.');
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  return ctx.getImageData(0, 0, width, height);
}

/** Odreže prozirne rubove (nakon uklanjanja pozadine) i doda mali razmak. */
export async function trimTransparent(blob: Blob, padding = 8): Promise<Blob> {
  const bitmap = await decode(blob);
  const canvas = createCanvas(bitmap.width, bitmap.height);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    bitmap.close();
    return blob;
  }
  ctx.drawImage(bitmap, 0, 0);
  const { data, width, height } = ctx.getImageData(0, 0, bitmap.width, bitmap.height);
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if ((data[(y * width + x) * 4 + 3] as number) > 24) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) {
    bitmap.close();
    return blob; // sve prozirno — ne diramo
  }
  const x0 = Math.max(0, minX - padding);
  const y0 = Math.max(0, minY - padding);
  const w = Math.min(width, maxX + padding + 1) - x0;
  const h = Math.min(height, maxY + padding + 1) - y0;
  const out = createCanvas(w, h);
  out.getContext('2d')?.drawImage(bitmap, x0, y0, w, h, 0, 0, w, h);
  bitmap.close();
  return toBlob(out);
}
