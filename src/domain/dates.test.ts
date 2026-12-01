import { describe, expect, it } from 'vitest';
import { addDays, daysBetween, seasonOf, toDay } from './dates';

describe('dates', () => {
  it('toDay formatira lokalni datum', () => {
    expect(toDay(new Date(2026, 10, 30))).toBe('2026-11-30');
    expect(toDay(new Date(2026, 0, 5))).toBe('2026-01-05');
  });

  it('addDays prelazi granice mjeseca i godine', () => {
    expect(addDays('2026-11-30', 1)).toBe('2026-12-01');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('daysBetween računa razliku u danima (i negativnu)', () => {
    expect(daysBetween('2026-11-30', '2026-12-01')).toBe(1);
    expect(daysBetween('2026-12-01', '2026-11-30')).toBe(-1);
    expect(daysBetween('2026-01-01', '2026-12-31')).toBe(364);
  });

  it('seasonOf vraća godišnje doba', () => {
    expect(seasonOf('2026-12-15')).toBe('winter');
    expect(seasonOf('2026-02-01')).toBe('winter');
    expect(seasonOf('2026-04-10')).toBe('spring');
    expect(seasonOf('2026-07-01')).toBe('summer');
    expect(seasonOf('2026-10-31')).toBe('autumn');
  });
});
