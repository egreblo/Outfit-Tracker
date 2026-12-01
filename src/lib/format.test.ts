import { describe, expect, it } from 'vitest';
import { formatDays, formatDayLong, formatDayShort, formatRecognized } from './format';

describe('format', () => {
  it('formatDays koristi ispravan oblik', () => {
    expect(formatDays(1)).toBe('1 dan');
    expect(formatDays(2)).toBe('2 dana');
    expect(formatDays(11)).toBe('11 dana');
    expect(formatDays(21)).toBe('21 dan');
    expect(formatDays(92)).toBe('92 dana');
  });

  it('formatRecognized slaže broj i oblik', () => {
    expect(formatRecognized(1)).toBe('Prepoznat 1 komad');
    expect(formatRecognized(3)).toBe('Prepoznata 3 komada');
    expect(formatRecognized(5)).toBe('Prepoznato 5 komada');
    expect(formatRecognized(12)).toBe('Prepoznato 12 komada');
    expect(formatRecognized(21)).toBe('Prepoznat 21 komad');
    expect(formatRecognized(22)).toBe('Prepoznata 22 komada');
  });

  it('formatDayShort vraća kratki datum', () => {
    expect(formatDayShort('2026-11-30')).toBe('30. 11. 2026.');
    expect(formatDayShort('2026-01-05')).toBe('5. 1. 2026.');
  });

  it('formatDayLong vraća dan u tjednu i datum', () => {
    expect(formatDayLong('2026-11-30')).toMatch(/^Ponedjeljak, 30\. studenoga/);
  });
});
