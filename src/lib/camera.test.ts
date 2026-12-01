import { describe, expect, it } from 'vitest';
import { coverCrop, scaleToFit } from './camera';

describe('camera', () => {
  it('scaleToFit ne povećava male slike', () => {
    expect(scaleToFit({ width: 800, height: 600 }, 1600)).toEqual({ width: 800, height: 600 });
  });

  it('scaleToFit smanjuje dulju stranicu i čuva omjer', () => {
    expect(scaleToFit({ width: 3200, height: 2400 }, 1600)).toEqual({ width: 1600, height: 1200 });
    expect(scaleToFit({ width: 1080, height: 1920 }, 960)).toEqual({ width: 540, height: 960 });
  });

  it('coverCrop: širi okvir od slike odreže gore i dolje', () => {
    // slika 1000x1000, okvir 200x100 -> vidi se središnja traka visine 500
    expect(coverCrop({ width: 1000, height: 1000 }, { width: 200, height: 100 })).toEqual({ sx: 0, sy: 250, sw: 1000, sh: 500 });
  });

  it('coverCrop: užu okvir od slike odreže lijevo i desno', () => {
    // video 1920x1080 (krajolik), okvir 300x600 (portret) -> vidi se središnja traka širine 540
    const crop = coverCrop({ width: 1920, height: 1080 }, { width: 300, height: 600 });
    expect(crop.sh).toBe(1080);
    expect(crop.sw).toBe(540);
    expect(crop.sx).toBe(690);
    expect(crop.sy).toBe(0);
  });

  it('coverCrop: isti omjer = cijela slika', () => {
    expect(coverCrop({ width: 400, height: 300 }, { width: 200, height: 150 })).toEqual({ sx: 0, sy: 0, sw: 400, sh: 300 });
  });

  it('coverCrop: neispravne veličine ne ruše izračun', () => {
    expect(coverCrop({ width: 0, height: 0 }, { width: 100, height: 100 })).toEqual({ sx: 0, sy: 0, sw: 0, sh: 0 });
    expect(coverCrop({ width: 400, height: 300 }, { width: 0, height: 0 })).toEqual({ sx: 0, sy: 0, sw: 400, sh: 300 });
  });
});
