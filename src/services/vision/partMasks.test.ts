import { describe, expect, it } from 'vitest';
import { cutoutRgba, maskBounds, unionMasks } from './partMasks';

/** Maska 6x4 iz teksta: '#' = uključeno. */
function mask(rows: string[]): Uint8ClampedArray {
  return Uint8ClampedArray.from(rows.join('').split('').map((c) => (c === '#' ? 255 : 0)));
}

describe('partMasks', () => {
  it('unionMasks spaja lijevu i desnu cipelu', () => {
    const left = mask(['##....', '......']);
    const right = mask(['....##', '......']);
    expect(Array.from(unionMasks([left, right]))).toEqual(Array.from(mask(['##..##', '......'])));
    expect(unionMasks([]).length).toBe(0);
  });

  it('maskBounds daje okvir i broj piksela', () => {
    const m = mask(['......', '.##...', '.###..', '......']);
    expect(maskBounds(m, 6, 4)).toEqual({ left: 1, top: 1, width: 3, height: 2, count: 5 });
  });

  it('maskBounds: prazna maska nema okvir', () => {
    expect(maskBounds(mask(['......', '......']), 6, 2)).toBeNull();
  });

  it('cutoutRgba kopira boje samo ondje gdje je maska, ostalo je prozirno', () => {
    // slika 3x2, svaki piksel ima R = redni broj piksela
    const rgba = new Uint8ClampedArray(3 * 2 * 4);
    for (let i = 0; i < 6; i++) rgba.set([i * 10, 1, 2, 255], i * 4);
    const m = mask(['.##', '.#.']); // uključeni pikseli 1, 2 i 4
    const bounds = maskBounds(m, 3, 2);
    expect(bounds).toEqual({ left: 1, top: 0, width: 2, height: 2, count: 3 });

    const crop = cutoutRgba(rgba, m, 3, bounds!);
    expect(Array.from(crop)).toEqual([
      10, 1, 2, 255, /* piksel 1 */ 20, 1, 2, 255, /* piksel 2 */
      40, 1, 2, 255, /* piksel 4 */ 0, 0, 0, 0, /* izvan maske */
    ]);
  });
});
