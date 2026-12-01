import { describe, expect, it } from 'vitest';
import { formatDays, formatDayLong } from './format';

describe('format', () => {
  it('formatDays koristi ispravan oblik', () => {
    expect(formatDays(1)).toBe('1 dan');
    expect(formatDays(2)).toBe('2 dana');
    expect(formatDays(11)).toBe('11 dana');
    expect(formatDays(21)).toBe('21 dan');
    expect(formatDays(92)).toBe('92 dana');
  });

  it('formatDayLong vraća dan u tjednu i datum', () => {
    expect(formatDayLong('2026-11-30')).toMatch(/^Ponedjeljak, 30\. studenoga/);
  });
});
