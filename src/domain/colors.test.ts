import { describe, expect, it } from 'vitest';
import { colorDistance, colorHarmony, colorRef, hexToRgb, isNeutral, matchDistance, nearestColorName, rgbToHex } from './colors';

describe('colors', () => {
  it('pretvara hex <-> rgb', () => {
    expect(hexToRgb('#2F5D50')).toEqual([47, 93, 80]);
    expect(rgbToHex(47, 93, 80)).toBe('#2F5D50');
  });

  it('nearestColorName pronalazi imenovanu boju', () => {
    expect(nearestColorName('#2B2B2B')).toBe('black');
    expect(nearestColorName('#F7F5EE')).toBe('white');
    expect(nearestColorName('#A9BCD3')).toBe('lightblue');
    expect(nearestColorName('#B8432F')).toBe('red');
    expect(nearestColorName('#1E1E1E')).toBe('black');
  });

  it('colorDistance je 0 za istu boju i raste s razlikom', () => {
    expect(colorDistance('#B8432F', '#B8432F')).toBe(0);
    expect(colorDistance('#B8432F', '#C04A35')).toBeLessThan(colorDistance('#B8432F', '#3E5F8A'));
  });

  it('matchDistance: ista boja je 0, a promjena svjetline kod obojenih je blaža od promjene nijanse', () => {
    expect(matchDistance('#3E5F8A', '#3E5F8A')).toBe(0);
    const darkerBlue = '#2C4666';
    // slika pri slabijem svjetlu: ista plava, tamnija — i dalje bliža plavoj nego crvenoj
    expect(matchDistance('#3E5F8A', darkerBlue)).toBeLessThan(matchDistance('#3E5F8A', '#B8432F'));
    // svjetlina se kod obojenih računa blaže nego u običnoj ΔE razlici
    expect(matchDistance('#3E5F8A', darkerBlue)).toBeLessThan(colorDistance('#3E5F8A', darkerBlue));
  });

  it('matchDistance: neutralne boje se razlikuju po svjetlini', () => {
    expect(matchDistance('#F7F5EE', '#2B2B2B')).toBeGreaterThan(40); // bijela vs crna
    expect(matchDistance('#F7F5EE', '#2B2B2B')).toBeGreaterThan(matchDistance('#F7F5EE', '#A9ADAD')); // bijela bliža sivoj
    expect(matchDistance('#2B2B2B', '#A9ADAD')).toBeGreaterThan(20); // crna vs siva
  });

  it('neutralne boje se slažu sa svime, kontrast tonova slabije', () => {
    expect(isNeutral(colorRef('gray'))).toBe(true);
    expect(isNeutral(colorRef('red'))).toBe(false);
    expect(colorHarmony(colorRef('red'), colorRef('white'))).toBe(0.9);
    expect(colorHarmony(colorRef('red'), colorRef('green'))).toBeLessThan(colorHarmony(colorRef('red'), colorRef('white')));
  });
});
