/**
 * Boje: imenovana paleta, najbliža boja uzorku i ocjena slaganja dviju boja.
 */
import type { ColorRef } from './types';
import { COLOR_NAMES, type ColorName } from './vocabulary';

/** Paleta iz dizajna. Ovdje se mijenjaju nijanse. */
export const PALETTE: Record<ColorName, string> = {
  white: '#F7F5EE',
  black: '#2B2B2B',
  gray: '#A9ADAD',
  beige: '#D8C7A8',
  brown: '#8A6A4F',
  red: '#B8432F',
  pink: '#E7A8B5',
  yellow: '#E3B94A',
  green: '#4B5A3E',
  lightblue: '#A9BCD3',
  blue: '#3E5F8A',
  purple: '#7A6A9A',
};

export function colorRef(name: ColorName): ColorRef {
  return { name, hex: PALETTE[name] };
}

export function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  return [parseInt(full.slice(0, 2), 16), parseInt(full.slice(2, 4), 16), parseInt(full.slice(4, 6), 16)];
}

export function rgbToHex(r: number, g: number, b: number): string {
  const part = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${part(r)}${part(g)}${part(b)}`.toUpperCase();
}

/** sRGB -> CIE Lab (D65). Lab je bliži ljudskom doživljaju razlike boja nego RGB. */
export function rgbToLab(r: number, g: number, b: number): [number, number, number] {
  const lin = (v: number) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  const [lr, lg, lb] = [lin(r), lin(g), lin(b)];
  const x = (lr * 0.4124564 + lg * 0.3575761 + lb * 0.1804375) / 0.95047;
  const y = lr * 0.2126729 + lg * 0.7151522 + lb * 0.072175;
  const z = (lr * 0.0193339 + lg * 0.119192 + lb * 0.9503041) / 1.08883;
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const [fx, fy, fz] = [f(x), f(y), f(z)];
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

/** Razlika dviju boja (ΔE76). Oko 2 je jedva primjetno, preko 20 jasno različito. */
export function colorDistance(hexA: string, hexB: string): number {
  const a = rgbToLab(...hexToRgb(hexA));
  const b = rgbToLab(...hexToRgb(hexB));
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

/** Ispod ove zasićenosti (Lab chroma) boja se smatra neutralnom. */
const NEUTRAL_CHROMA = 12;

/**
 * Razlika boja za prepoznavanje odjeće sa slike. Osvjetljenje na fotografiji uvijek se razlikuje od
 * osvjetljenja na slici komada, pa se svjetlina računa s manjom težinom, a nijansa i zasićenost s punom.
 * Neutralne boje (bijela, siva, crna) razlikuju se gotovo samo po svjetlini, pa tamo svjetlina ostaje važna.
 */
export function matchDistance(hexA: string, hexB: string): number {
  const a = rgbToLab(...hexToRgb(hexA));
  const b = rgbToLab(...hexToRgb(hexB));
  const chroma = Math.max(Math.hypot(a[1], a[2]), Math.hypot(b[1], b[2]));
  const lightnessWeight = chroma < NEUTRAL_CHROMA ? 0.9 : 0.5;
  return Math.hypot(lightnessWeight * (a[0] - b[0]), a[1] - b[1], a[2] - b[2]);
}

/** Najbliža imenovana boja zadanom heksu. */
export function nearestColorName(hex: string): ColorName {
  let best: ColorName = 'gray';
  let bestDistance = Infinity;
  for (const name of COLOR_NAMES) {
    const d = colorDistance(hex, PALETTE[name]);
    if (d < bestDistance) {
      bestDistance = d;
      best = name;
    }
  }
  return best;
}

export function hexToHsl(hex: string): { h: number; s: number; l: number } {
  const [r, g, b] = hexToRgb(hex).map((v) => v / 255) as [number, number, number];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return { h: 0, s: 0, l };
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h *= 60;
  return { h, s, l };
}

/** Neutralne boje se slažu sa svime. */
const NEUTRALS: ReadonlySet<ColorName> = new Set(['white', 'black', 'gray', 'beige', 'brown']);

export function isNeutral(color: ColorRef): boolean {
  return NEUTRALS.has(color.name) || hexToHsl(color.hex).s < 0.15;
}

/**
 * Ocjena slaganja dviju boja, 0..1.
 * Pravila: neutralne se slažu sa svime; inače gleda razliku tonova
 * (srodni i komplementarni tonovi dobro, ostalo slabije).
 */
export function colorHarmony(a: ColorRef, b: ColorRef): number {
  if (isNeutral(a) || isNeutral(b)) return 0.9;
  const hueDiff = Math.abs(hexToHsl(a.hex).h - hexToHsl(b.hex).h);
  const d = hueDiff > 180 ? 360 - hueDiff : hueDiff;
  if (d < 20) return 0.8; // ista obitelj
  if (d < 50) return 0.75; // srodni tonovi
  if (d >= 150) return 0.7; // komplementarni
  if (d >= 100) return 0.5;
  return 0.4;
}
