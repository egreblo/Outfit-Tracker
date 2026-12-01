import { describe, expect, it } from 'vitest';
import { nearestColorName } from '@/domain';
import { dominantColorHex } from './colorMath';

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
