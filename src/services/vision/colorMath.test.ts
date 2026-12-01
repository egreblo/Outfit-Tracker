import { describe, expect, it } from 'vitest';
import { nearestColorName } from '@/domain';
import { dominantColorHex, dominantColors } from './colorMath';

/** Pravi sliku wxh: pozadina `bg`, u sredini kvadrat boje `fg` (RGBA). */
function image(width: number, height: number, bg: [number, number, number, number], fg: [number, number, number, number]) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const inside = x >= width / 4 && x < (3 * width) / 4 && y >= height / 4 && y < (3 * height) / 4;
      const color = inside ? fg : bg;
      data.set(color, (y * width + x) * 4);
    }
  }
  return data;
}

describe('dominantColors', () => {
  it('vraća boje po zastupljenosti: velika plava ploha i manja crvena', () => {
    // 32x32 prozirno, lijeva 3/4 plava, desna 1/4 crvena (samo neprozirni pikseli se računaju)
    const data = new Uint8ClampedArray(32 * 32 * 4);
    for (let y = 0; y < 32; y++) {
      for (let x = 0; x < 32; x++) data.set(x < 24 ? [62, 95, 138, 255] : [184, 67, 47, 255], (y * 32 + x) * 4);
    }
    // gornji red ostaje prozirni da se vidi da prozirnost ulazi u obzir
    for (let x = 0; x < 32; x++) data.set([0, 0, 0, 0], x * 4);

    const colors = dominantColors(data, 32, 32, 2);
    expect(colors).toHaveLength(2);
    expect(nearestColorName(colors[0]!.hex)).toBe('blue');
    expect(nearestColorName(colors[1]!.hex)).toBe('red');
    expect(colors[0]!.share).toBeGreaterThan(0.6);
    expect(colors[0]!.share + colors[1]!.share).toBeCloseTo(1, 5);
  });

  it('potpuno prozirna slika nema boja', () => {
    expect(dominantColors(new Uint8ClampedArray(8 * 8 * 4), 8, 8)).toEqual([]);
  });
});

describe('dominantColorHex', () => {
  it('crveni komad na bijeloj pozadini (bez prozirnosti)', () => {
    const hex = dominantColorHex(image(32, 32, [255, 255, 255, 255], [184, 67, 47, 255]), 32, 32);
    expect(nearestColorName(hex)).toBe('red');
  });

  it('bijeli komad na crnoj pozadini — pozadina se izbacuje', () => {
    const hex = dominantColorHex(image(32, 32, [10, 10, 10, 255], [245, 245, 240, 255]), 32, 32);
    expect(nearestColorName(hex)).toBe('white');
  });

  it('prozirna pozadina (nakon uklanjanja pozadine) se ignorira', () => {
    const hex = dominantColorHex(image(32, 32, [0, 0, 0, 0], [62, 95, 138, 255]), 32, 32);
    expect(nearestColorName(hex)).toBe('blue');
  });

  it('jednobojna slika vraća tu boju', () => {
    const data = new Uint8ClampedArray(16 * 16 * 4);
    for (let i = 0; i < data.length; i += 4) data.set([75, 90, 62, 255], i);
    expect(nearestColorName(dominantColorHex(data, 16, 16))).toBe('green');
  });
});
