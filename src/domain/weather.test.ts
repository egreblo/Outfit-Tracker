import { describe, expect, it } from 'vitest';
import { makeItem, makeWeather } from './testing';
import { itemFitsWeather, tempBand, weatherAdvice, weatherNeeds } from './weather';

describe('weather', () => {
  it('tempBand razvrstava osjet temperature', () => {
    expect(tempBand(7.9)).toBe('cold');
    expect(tempBand(8)).toBe('cool');
    expect(tempBand(15.9)).toBe('cool');
    expect(tempBand(16)).toBe('warm');
    expect(tempBand(24)).toBe('hot');
  });

  it('weatherNeeds prepoznaje kišu i vjetar', () => {
    expect(weatherNeeds(makeWeather({ condition: 'rain' })).rain).toBe(true);
    expect(weatherNeeds(makeWeather({ precipitationProbability: 60 })).rain).toBe(true);
    expect(weatherNeeds(makeWeather({ precipitationProbability: 20 })).rain).toBe(false);
    expect(weatherNeeds(makeWeather({ windKmh: 25 })).windy).toBe(true);
    expect(weatherNeeds(makeWeather({ windKmh: 10 })).windy).toBe(false);
  });

  it('weatherAdvice: hladno traži jaknu, vrućina ne traži ništa', () => {
    const cold = weatherAdvice({ band: 'cold', rain: false, windy: false });
    expect(cold.warmJacket).toBe(true);
    expect(cold.longSleeves).toBe(true);
    expect(cold.closedShoes).toBe(true);
    const hot = weatherAdvice({ band: 'hot', rain: false, windy: false });
    expect(hot.warmJacket).toBe(false);
    expect(hot.longTrousers).toBe(false);
    expect(weatherAdvice({ band: 'warm', rain: true, windy: false }).rainProtection).toBe(true);
  });

  it('itemFitsWeather gleda temperaturne razrede predmeta', () => {
    const shorts = makeItem({ kind: 'shorts' });
    expect(itemFitsWeather(shorts, { band: 'hot', rain: false, windy: false })).toBe(true);
    expect(itemFitsWeather(shorts, { band: 'cold', rain: false, windy: false })).toBe(false);
  });
});
