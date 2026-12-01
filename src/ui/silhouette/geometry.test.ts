import { describe, expect, it } from 'vitest';
import { proportions } from './geometry';

describe('proportions', () => {
  it('prosječno (0) ne mijenja ništa', () => {
    const p = proportions(0);
    expect(p.upper).toBe('translate(0 64) scale(1 1.0000) translate(0 -64)');
    expect(p.lower).toBe('translate(0 200.00) scale(1 1.0000) translate(0 -200)');
    expect(p.pantsY).toBe(154);
    expect(p.pantsH).toBe(210);
    expect(p.ankleY).toBe(362);
  });

  it('duže noge skraćuju trup, ali ukupna visina ostaje ista', () => {
    const long = proportions(100);
    const short = proportions(-100);
    expect(long.upper).toContain('scale(1 0.8800)');
    expect(long.lower).toContain('scale(1 1.1000)');
    expect(short.upper).toContain('scale(1 1.1200)');
    expect(Math.abs(long.ankleY - 362)).toBeLessThan(0.5);
    expect(Math.abs(short.ankleY - 362)).toBeLessThan(0.5);
    expect(long.pantsY).toBeLessThan(short.pantsY);
  });

  it('vrijednosti izvan raspona se ograničavaju', () => {
    expect(proportions(500).upper).toBe(proportions(100).upper);
    expect(proportions(-500).lower).toBe(proportions(-100).lower);
  });
});
