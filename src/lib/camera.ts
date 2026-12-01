/**
 * Čista geometrija za slikanje kamerom uživo (bez preglednika, pa se lako testira).
 * Sama kamera (getUserMedia, <video>, canvas) je u useCamera.ts.
 */

export interface Size {
  width: number;
  height: number;
}

/** Izrezak izvorne slike: početak (sx, sy) i veličina (sw, sh). */
export interface Crop {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

/** Smanji veličinu tako da dulja stranica nije veća od `maxSide` (omjer ostaje isti). */
export function scaleToFit(size: Size, maxSide: number): Size {
  const longest = Math.max(size.width, size.height);
  if (longest <= maxSide) return size;
  const scale = maxSide / longest;
  return { width: Math.round(size.width * scale), height: Math.round(size.height * scale) };
}

/**
 * Dio slike koji je vidljiv u okviru kad je slika prikazana s `object-fit: cover`
 * (ispunjava okvir i višak se odreže). Tako snimka odgovara onome što je korisnik vidio.
 */
export function coverCrop(source: Size, box: Size): Crop {
  if (source.width <= 0 || source.height <= 0 || box.width <= 0 || box.height <= 0) {
    return { sx: 0, sy: 0, sw: source.width, sh: source.height };
  }
  const scale = Math.max(box.width / source.width, box.height / source.height);
  const sw = box.width / scale;
  const sh = box.height / scale;
  return { sx: (source.width - sw) / 2, sy: (source.height - sh) / 2, sw, sh };
}
