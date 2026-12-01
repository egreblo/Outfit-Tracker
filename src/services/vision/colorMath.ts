/**
 * Dominantna boja komada iz piksela slike (čista matematika, bez preglednika).
 *
 * 1. Odbaci pozadinu: ako slika ima prozirnost (nakon uklanjanja pozadine), gledamo
 *    samo neprozirne piksele; inače procijenimo pozadinu s ruba slike i izbacimo
 *    piksele slične njoj.
 * 2. K-means (k=3) nad preostalim pikselima; uzmemo najveću skupinu.
 */
import { colorDistance, rgbToHex } from '@/domain';

type Rgb = [number, number, number];

const OPAQUE_ALPHA = 200;
const BACKGROUND_DISTANCE = 18;

function collectPixels(data: Uint8ClampedArray, width: number, height: number): Rgb[] {
  const all: Rgb[] = [];
  let hasTransparency = false;
  for (let i = 0; i < data.length; i += 4) {
    if ((data[i + 3] as number) < 250) hasTransparency = true;
  }

  if (hasTransparency) {
    for (let i = 0; i < data.length; i += 4) {
      if ((data[i + 3] as number) >= OPAQUE_ALPHA) all.push([data[i] as number, data[i + 1] as number, data[i + 2] as number]);
    }
    return all;
  }

  // Bez prozirnosti: pozadinu procjenjujemo kao prosječnu boju vanjskog ruba (2 px).
  const border: Rgb[] = [];
  const ring = 2;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const pixel: Rgb = [data[i] as number, data[i + 1] as number, data[i + 2] as number];
      all.push(pixel);
      if (x < ring || y < ring || x >= width - ring || y >= height - ring) border.push(pixel);
    }
  }
  if (border.length === 0) return all;
  const avg = border.reduce<Rgb>((s, p) => [s[0] + p[0], s[1] + p[1], s[2] + p[2]], [0, 0, 0]).map((v) => v / border.length) as Rgb;
  const bgHex = rgbToHex(...avg);
  const foreground = all.filter((p) => colorDistance(rgbToHex(...p), bgHex) > BACKGROUND_DISTANCE);
  // Ako je "pozadina" gotovo cijela slika, bolje je ne izbacivati ništa.
  return foreground.length >= all.length * 0.05 ? foreground : all;
}

/** K-means nad pikselima: središta skupina i koliko piksela pripada kojoj. */
function kmeans(pixels: Rgb[], k = 3, iterations = 8): { centers: Rgb[]; counts: number[] } {
  if (pixels.length === 0) return { centers: [[128, 128, 128]], counts: [0] };
  // Početni centri: piksele razmaknute po svjetlini.
  const sorted = [...pixels].sort((a, b) => a[0] + a[1] + a[2] - (b[0] + b[1] + b[2]));
  let centers: Rgb[] = Array.from({ length: k }, (_, i) => sorted[Math.floor(((i + 0.5) / k) * sorted.length)] as Rgb);
  let counts: number[] = [];

  for (let it = 0; it < iterations; it++) {
    const sums: number[][] = centers.map(() => [0, 0, 0, 0]);
    for (const p of pixels) {
      let best = 0;
      let bestD = Infinity;
      for (let c = 0; c < centers.length; c++) {
        const ctr = centers[c] as Rgb;
        const d = (p[0] - ctr[0]) ** 2 + (p[1] - ctr[1]) ** 2 + (p[2] - ctr[2]) ** 2;
        if (d < bestD) {
          bestD = d;
          best = c;
        }
      }
      const s = sums[best] as number[];
      s[0]! += p[0];
      s[1]! += p[1];
      s[2]! += p[2];
      s[3]! += 1;
    }
    counts = sums.map((s) => s[3] as number);
    centers = sums.map((s, c) => ((s[3] as number) > 0 ? [(s[0] as number) / (s[3] as number), (s[1] as number) / (s[3] as number), (s[2] as number) / (s[3] as number)] : (centers[c] as Rgb)) as Rgb);
  }
  return { centers, counts };
}

/** RGBA podaci (npr. iz canvasa) -> dominantna boja kao heks. */
export function dominantColorHex(data: Uint8ClampedArray, width: number, height: number): string {
  const { centers, counts } = kmeans(collectPixels(data, width, height));
  const [r, g, b] = centers[counts.indexOf(Math.max(...counts))] as Rgb;
  return rgbToHex(r, g, b);
}

export interface ColorShare {
  hex: string;
  /** Udio piksela te boje među promatranim pikselima (0–1). */
  share: number;
}

/** Do `k` dominantnih boja, najzastupljenija prva (npr. jakna i majica ispod nje na istom isječku). */
export function dominantColors(data: Uint8ClampedArray, width: number, height: number, k = 3): ColorShare[] {
  const pixels = collectPixels(data, width, height);
  if (pixels.length === 0) return [];
  const { centers, counts } = kmeans(pixels, k);
  const total = counts.reduce((sum, count) => sum + count, 0);
  return centers
    .map((center, i) => ({ hex: rgbToHex(...center), share: (counts[i] ?? 0) / total }))
    .filter((color) => color.share > 0)
    .sort((a, b) => b.share - a.share);
}
