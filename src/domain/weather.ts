/**
 * Prognoza -> što je potrebno obući.
 * Ova pravila odgovaraju na pitanje: "je li hladno, kišovito, vjetrovito i što to znači za odjeću?"
 */
import type { Item, Weather } from './types';
import type { TempBand } from './vocabulary';

export interface WeatherNeeds {
  /** Razred prema OSJETU temperature (ne prema izmjerenoj). */
  band: TempBand;
  rain: boolean;
  windy: boolean;
}

export const BAND_LIMITS = { cold: 8, cool: 16, warm: 24 } as const;
export const WINDY_KMH = 20;
export const RAIN_PROBABILITY = 50;

export function tempBand(apparentC: number): TempBand {
  if (apparentC < BAND_LIMITS.cold) return 'cold';
  if (apparentC < BAND_LIMITS.cool) return 'cool';
  if (apparentC < BAND_LIMITS.warm) return 'warm';
  return 'hot';
}

export function weatherNeeds(weather: Weather): WeatherNeeds {
  const wet = weather.condition === 'rain' || weather.condition === 'drizzle' || weather.condition === 'storm' || weather.condition === 'snow';
  return {
    band: tempBand(weather.apparentC),
    rain: wet || weather.precipitationProbability >= RAIN_PROBABILITY,
    windy: weather.windKmh >= WINDY_KMH,
  };
}

/** Savjeti za današnje vrijeme (UI ih pretvara u oznake poput "Topla jakna"). */
export interface WeatherAdvice {
  warmJacket: boolean;
  longSleeves: boolean;
  longTrousers: boolean;
  closedShoes: boolean;
  scarf: boolean;
  rainProtection: boolean;
}

export function weatherAdvice(needs: WeatherNeeds): WeatherAdvice {
  const coldish = needs.band === 'cold' || needs.band === 'cool';
  return {
    warmJacket: needs.band === 'cold' || (needs.band === 'cool' && needs.windy),
    longSleeves: coldish,
    longTrousers: coldish,
    closedShoes: coldish || needs.rain,
    scarf: needs.band === 'cold' || (needs.windy && coldish),
    rainProtection: needs.rain,
  };
}

/** Odgovara li predmet današnjem vremenu? (po temperaturnom razredu) */
export function itemFitsWeather(item: Pick<Item, 'tempBands'>, needs: WeatherNeeds): boolean {
  return item.tempBands.includes(needs.band);
}
