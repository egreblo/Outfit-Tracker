/**
 * Vektorski oblici odjeće na silueti (po "izgledu" = StyleVariant).
 *
 * Svaki oblik je skup SVG staza:
 *  - role "fill"  : tijelo odjevnog predmeta (boji se bojom komada)
 *  - role "shade" : tamniji detalj (ovratnik, kapuljača)
 *  - role "line"  : linija (porub, zatvarač)
 *  - role "sole"  : svijetli taban cipele
 *
 * Novi oblik = novi unos u SHAPES (+ StyleVariant u domain/vocabulary.ts i
 * vrsta u domain/catalog.ts). Staze su normalizirane na okvir 100x100 ("box"
 * oblici) ili su crtane izravno u koordinatama figure ("absolute", "foot").
 */
import type { StyleVariant } from '@/domain';

export type PartRole = 'fill' | 'shade' | 'line' | 'sole';
export interface Part {
  d: string;
  role: PartRole;
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Odjeća na tijelu: crta se u okviru `box`, razvlači se skupa s trupom. */
export interface BodyShape {
  type: 'body';
  box: Box;
  parts: Part[];
}
/** Donji dio: širina je fiksna, visina je dio visine nogu (`heightFactor`). */
export interface LegsShape {
  type: 'legs';
  heightFactor: number;
  parts: Part[];
}
/** Cipela: crta se lijeva, desna je zrcalna slika. */
export interface FootShape {
  type: 'foot';
  parts: Part[];
}
/** Dodaci (kapa, šal, remen) u koordinatama figure. `follows` = prati li trup. */
export interface AccessoryShape {
  type: 'accessory';
  follows: 'static' | 'torso';
  parts: Part[];
}
export type Shape = BodyShape | LegsShape | FootShape | AccessoryShape;

const fill = (d: string): Part => ({ d, role: 'fill' });
const shade = (d: string): Part => ({ d, role: 'shade' });
const line = (d: string): Part => ({ d, role: 'line' });
const sole = (d: string): Part => ({ d, role: 'sole' });

const TEE_BOX: Box = { x: 12, y: 64, w: 104, h: 96 };
const SWEATER_BODY = 'M38 6 Q50 18 62 6 L88 18 L100 88 L84 92 L76 44 L78 98 L22 98 L24 44 L16 92 L0 88 L12 18 Z';
const JACKET_BODY = 'M36 4 L50 14 L64 4 L88 16 L100 84 L86 88 L77 46 L79 98 L21 98 L23 46 L14 88 L0 84 L12 16 Z';
const JACKET_DETAILS: Part[] = [line('M50 14 L50 98'), shade('M36 4 L50 14 L44 22 L30 10 Z M64 4 L50 14 L56 22 L70 10 Z')];
const SHOE_SOLE = sole('M30 380 L64 380 L64 386 Q64 388 60 388 L34 388 Q30 388 30 386 Z');

export const SHAPES: Record<StyleVariant, Shape> = {
  // --- Tijelo -------------------------------------------------------------
  'tee-short': { type: 'body', box: TEE_BOX, parts: [fill('M38 6 Q50 20 62 6 L88 20 L98 40 L80 48 L74 40 L76 96 L24 96 L26 40 L20 48 L2 40 L12 20 Z')] },
  'tee-long': { type: 'body', box: TEE_BOX, parts: [fill('M38 6 Q50 20 62 6 L88 20 L100 86 L86 90 L74 44 L76 96 L24 96 L26 44 L14 90 L0 86 L12 20 Z')] },
  tank: { type: 'body', box: TEE_BOX, parts: [fill('M30 6 L38 6 Q50 28 62 6 L70 6 L77 32 L75 96 L25 96 L23 32 Z')] },
  shirt: {
    type: 'body',
    box: TEE_BOX,
    parts: [fill('M36 6 L50 22 L64 6 L88 20 L100 86 L86 90 L74 44 L76 96 L24 96 L26 44 L14 90 L0 86 L12 20 Z'), shade('M36 6 L50 22 L42 26 L28 12 Z M64 6 L50 22 L58 26 L72 12 Z'), line('M50 22 L50 96')],
  },
  sweater: { type: 'body', box: { x: 10, y: 62, w: 108, h: 102 }, parts: [fill(SWEATER_BODY), shade('M38 6 Q50 18 62 6 L60 11 Q50 23 40 11 Z'), line('M22 90 L78 90')] },
  hoodie: { type: 'body', box: { x: 10, y: 62, w: 108, h: 102 }, parts: [fill(SWEATER_BODY), shade('M34 8 Q50 0 66 8 L62 18 Q50 26 38 18 Z'), line('M34 72 L66 72')] },
  vest: { type: 'body', box: { x: 14, y: 64, w: 100, h: 98 }, parts: [fill('M34 6 L50 26 L66 6 L74 6 L80 30 L78 98 L22 98 L20 30 L26 6 Z'), line('M50 26 L50 98')] },
  jacket: { type: 'body', box: { x: 6, y: 62, w: 116, h: 108 }, parts: [fill(JACKET_BODY), ...JACKET_DETAILS] },
  coat: { type: 'body', box: { x: 6, y: 62, w: 116, h: 158 }, parts: [fill(JACKET_BODY), ...JACKET_DETAILS] },
  dress: { type: 'body', box: { x: 22, y: 64, w: 84, h: 150 }, parts: [fill('M40 4 Q50 14 60 4 L72 4 L78 34 L70 44 L96 98 L4 98 L30 44 L22 34 L28 4 Z')] },

  // --- Noge ---------------------------------------------------------------
  'pants-straight': { type: 'legs', heightFactor: 1, parts: [fill('M0 0 L100 0 L94 100 L56 100 L50 22 L44 100 L6 100 Z'), line('M50 0 L50 22')] },
  shorts: { type: 'legs', heightFactor: 0.3, parts: [fill('M0 0 L100 0 L96 100 L56 100 L50 40 L44 100 L4 100 Z')] },
  skirt: { type: 'legs', heightFactor: 0.45, parts: [fill('M14 0 L86 0 L100 100 L0 100 Z')] },

  // --- Stopala (lijeva cipela; desna je zrcalna) ------------------------------
  sneakers: { type: 'foot', parts: [fill('M42 360 L60 360 Q64 372 64 378 Q64 386 56 386 L36 386 Q30 386 30 380 Q32 370 42 360 Z'), SHOE_SOLE] },
  boots: { type: 'foot', parts: [fill('M40 334 L60 334 L62 372 Q66 378 66 382 Q66 388 56 388 L34 388 Q28 388 28 382 Q30 372 40 372 Z'), SHOE_SOLE] },
  shoes: { type: 'foot', parts: [fill('M44 368 L60 368 Q66 376 66 382 Q66 388 58 388 L36 388 Q30 388 30 383 Q32 374 44 368 Z'), SHOE_SOLE] },

  // --- Dodaci -------------------------------------------------------------
  cap: { type: 'accessory', follows: 'static', parts: [fill('M42 22 Q44 6 64 5 Q84 6 86 22 Z'), fill('M80 20 L102 24 L100 28 L78 26 Z')] },
  hat: { type: 'accessory', follows: 'static', parts: [fill('M46 20 Q48 4 64 4 Q80 4 82 20 Z'), fill('M32 20 L96 20 L100 26 L28 26 Z')] },
  scarf: { type: 'accessory', follows: 'static', parts: [fill('M46 52 Q64 64 82 52 L86 68 Q64 80 42 68 Z'), fill('M56 70 L72 70 L74 104 L54 104 Z')] },
  belt: { type: 'accessory', follows: 'torso', parts: [fill('M36 152 L92 152 L92 159 L36 159 Z'), line('M60 150 L68 150 L68 161 L60 161 Z')] },
};
