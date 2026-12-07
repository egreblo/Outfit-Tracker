import { describe, expect, it } from 'vitest';
import {
  IDENTITY_VIEW,
  MAX_SCALE,
  MIN_SCALE,
  brushSizeInImage,
  clampView,
  containSize,
  contentOrigin,
  fitWithin,
  padBounds,
  paintDot,
  paintSegment,
  paintStroke,
  pinch,
  toImagePoint,
  visibleBounds,
  wheelZoomFactor,
  zoomAround,
  type BrushContext,
  type View,
} from './eraser';

/** Lažno platno koje samo bilježi što je crtano. */
function recorder() {
  const calls: string[] = [];
  const ctx = {
    lineWidth: 0,
    lineCap: 'butt',
    lineJoin: 'miter',
    fillStyle: '',
    strokeStyle: '',
    beginPath: () => calls.push('beginPath'),
    arc: (x: number, y: number, radius: number) => calls.push(`arc ${x},${y} r${radius}`),
    fill: () => calls.push('fill'),
    moveTo: (x: number, y: number) => calls.push(`moveTo ${x},${y}`),
    lineTo: (x: number, y: number) => calls.push(`lineTo ${x},${y}`),
    stroke: () => calls.push('stroke'),
  };
  return { calls, ctx: ctx as unknown as BrushContext & typeof ctx };
}

/** Sadržaj 200 × 100 u prozoru 400 × 400 (centriran: gornji lijevi kut u (100, 150)). */
const box = { width: 400, height: 400 };
const content = { width: 200, height: 100 };

describe('veličine', () => {
  it('fitWithin smanjuje, ali nikad ne povećava', () => {
    expect(fitWithin({ width: 3200, height: 1600 }, 1600)).toEqual({ width: 1600, height: 800 });
    expect(fitWithin({ width: 800, height: 600 }, 1600)).toEqual({ width: 800, height: 600 });
  });

  it('containSize povećava i smanjuje do okvira, uz razmak', () => {
    expect(containSize({ width: 100, height: 50 }, { width: 400, height: 400 })).toEqual({ width: 400, height: 200 });
    expect(containSize({ width: 100, height: 200 }, { width: 400, height: 220 }, 10)).toEqual({ width: 100, height: 200 });
    expect(containSize({ width: 800, height: 400 }, { width: 400, height: 400 }, 20)).toEqual({ width: 360, height: 180 });
  });

  it('contentOrigin centrira', () => {
    expect(contentOrigin(box, content)).toEqual({ x: 100, y: 150 });
  });
});

describe('dodir → slika', () => {
  const rect = { left: 10, top: 20, width: 200, height: 100 };

  it('toImagePoint preračunava iz ekrana u piksele slike', () => {
    expect(toImagePoint(10, 20, rect, { width: 1000, height: 500 })).toEqual({ x: 0, y: 0 });
    expect(toImagePoint(110, 70, rect, { width: 1000, height: 500 })).toEqual({ x: 500, y: 250 });
    expect(toImagePoint(210, 120, rect, { width: 1000, height: 500 })).toEqual({ x: 1000, y: 500 });
  });

  it('brushSizeInImage: gumica od 40 px na ekranu je veća na većoj slici i manja kad se zumira', () => {
    expect(brushSizeInImage(40, rect, { width: 1000, height: 500 })).toBe(200);
    // zumirano 2×: platno je na ekranu dvostruko šire, pa ista gumica pokriva upola manje slike
    expect(brushSizeInImage(40, { ...rect, width: 400 }, { width: 1000, height: 500 })).toBe(100);
  });
});

describe('zumiranje i pomicanje', () => {
  it('zumiranje drži točku pod prstom na istom mjestu', () => {
    const anchor = { x: 50, y: 20 };
    const view: View = { scale: 2, x: -30, y: 10 };
    const zoomed = zoomAround(view, 1.5, anchor);
    expect(zoomed.scale).toBe(3);
    // točka sadržaja ispod sidra prije i poslije zumiranja
    const before = { x: (anchor.x - view.x) / view.scale, y: (anchor.y - view.y) / view.scale };
    const after = { x: (anchor.x - zoomed.x) / zoomed.scale, y: (anchor.y - zoomed.y) / zoomed.scale };
    expect(after.x).toBeCloseTo(before.x);
    expect(after.y).toBeCloseTo(before.y);
  });

  it('zumiranje ostaje u rasponu', () => {
    expect(zoomAround(IDENTITY_VIEW, 100, { x: 0, y: 0 }).scale).toBe(MAX_SCALE);
    expect(zoomAround(IDENTITY_VIEW, 0.01, { x: 0, y: 0 }).scale).toBe(MIN_SCALE);
  });

  it('pinch: ista udaljenost prstiju samo pomiče', () => {
    const moved = pinch(IDENTITY_VIEW, [{ x: 0, y: 0 }, { x: 100, y: 0 }], [{ x: 10, y: 5 }, { x: 110, y: 5 }]);
    expect(moved).toEqual({ scale: 1, x: 10, y: 5 });
  });

  it('pinch: razmicanje prstiju zumira oko njihove sredine', () => {
    const zoomed = pinch(IDENTITY_VIEW, [{ x: 40, y: 50 }, { x: 60, y: 50 }], [{ x: 30, y: 50 }, { x: 70, y: 50 }]);
    expect(zoomed.scale).toBe(2);
    // točka (50, 50) sadržaja, koja je bila ispod sredine prstiju, ostaje na istom mjestu
    expect(50 * zoomed.scale + zoomed.x).toBeCloseTo(50);
    expect(50 * zoomed.scale + zoomed.y).toBeCloseTo(50);
  });

  it('wheelZoomFactor: gore povećava, dolje smanjuje', () => {
    expect(wheelZoomFactor(-100)).toBeGreaterThan(1);
    expect(wheelZoomFactor(100)).toBeLessThan(1);
    expect(wheelZoomFactor(0)).toBe(1);
  });

  it('clampView centrira sliku koja je manja od prozora', () => {
    expect(clampView({ scale: 1, x: 80, y: -40 }, box, content)).toEqual({ scale: 1, x: 0, y: 0 });
  });

  it('clampView ne da povući veću sliku preko ruba prozora', () => {
    // 4×: sadržaj je 800 × 400 u prozoru 400 × 400; lijevi rub smije biti najviše na 0, desni najmanje na 400
    const right = clampView({ scale: 4, x: 9999, y: 0 }, box, content);
    expect(100 + right.x).toBe(0);
    const left = clampView({ scale: 4, x: -9999, y: 0 }, box, content);
    expect(100 + left.x + 800).toBe(400);
    // vertikalno: visina 100 × 4 = 400 je jednaka visini prozora, pa ostaje centrirano
    expect(right.y).toBe(-150);
  });

  it('clampView drži zumiranje u rasponu', () => {
    expect(clampView({ scale: 50, x: 0, y: 0 }, box, content).scale).toBe(MAX_SCALE);
  });
});

describe('crtanje gumice', () => {
  it('paintDot: dodir bez povlačenja briše krug zadanog promjera', () => {
    const { calls, ctx } = recorder();
    paintDot(ctx, 30, { x: 5, y: 6 });
    expect(calls).toEqual(['beginPath', 'arc 5,6 r15', 'fill']);
    expect(ctx.lineWidth).toBe(30);
    expect(ctx.lineCap).toBe('round');
  });

  it('paintSegment: crta crtu između dvije točke', () => {
    const { calls, ctx } = recorder();
    paintSegment(ctx, 10, { x: 0, y: 0 }, { x: 3, y: 4 });
    expect(calls).toEqual(['beginPath', 'moveTo 0,0', 'lineTo 3,4', 'stroke']);
  });

  it('paintStroke: jedna točka je samo krug, više točaka je krug i linija kroz sve točke', () => {
    const single = recorder();
    paintStroke(single.ctx, { size: 8, points: [{ x: 1, y: 1 }] });
    expect(single.calls).toEqual(['beginPath', 'arc 1,1 r4', 'fill']);

    const many = recorder();
    paintStroke(many.ctx, { size: 8, points: [{ x: 1, y: 1 }, { x: 2, y: 2 }, { x: 3, y: 1 }] });
    expect(many.calls).toEqual(['beginPath', 'arc 1,1 r4', 'fill', 'beginPath', 'moveTo 1,1', 'lineTo 2,2', 'lineTo 3,1', 'stroke']);
  });

  it('paintStroke: potez bez točaka ne crta ništa', () => {
    const { calls, ctx } = recorder();
    paintStroke(ctx, { size: 8, points: [] });
    expect(calls).toEqual([]);
  });
});

describe('vidljivi dio slike', () => {
  /** RGBA slika width × height; `opaque` su točke (x, y) s punom neprozirnošću. */
  function image(width: number, height: number, opaque: Array<[number, number]>) {
    const rgba = new Uint8ClampedArray(width * height * 4);
    for (const [x, y] of opaque) rgba[(y * width + x) * 4 + 3] = 255;
    return rgba;
  }

  it('visibleBounds nalazi pravokutnik oko neprozirnih piksela', () => {
    expect(visibleBounds(image(10, 8, [[2, 3], [6, 5]]), 10, 8)).toEqual({ x: 2, y: 3, width: 5, height: 3 });
  });

  it('visibleBounds: sve prozirno je null, a gotovo prozirni pikseli se zanemaruju', () => {
    expect(visibleBounds(image(4, 4, []), 4, 4)).toBeNull();
    const faint = new Uint8ClampedArray(4 * 4 * 4);
    faint[3] = 10; // ispod praga
    expect(visibleBounds(faint, 4, 4)).toBeNull();
  });

  it('padBounds dodaje razmak, ali ostaje unutar slike', () => {
    expect(padBounds({ x: 2, y: 3, width: 5, height: 3 }, 2, { width: 10, height: 8 })).toEqual({ x: 0, y: 1, width: 9, height: 7 });
    expect(padBounds({ x: 0, y: 0, width: 10, height: 8 }, 8, { width: 10, height: 8 })).toEqual({ x: 0, y: 0, width: 10, height: 8 });
  });
});
