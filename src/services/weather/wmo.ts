import type { WeatherCondition } from '@/domain';

/**
 * Open-Meteo vraća "WMO kôd vremena" (0–99). Ovdje ga svodimo na nekoliko
 * grupa koje aplikacija razumije (vidi Weather.condition u domeni).
 * Tablica kodova: https://open-meteo.com/en/docs (odjeljak "WMO Weather interpretation codes").
 */
export function wmoToCondition(code: number): WeatherCondition {
  if (code === 0 || code === 1) return 'clear';
  if (code === 2 || code === 3) return 'cloudy';
  if (code === 45 || code === 48) return 'fog';
  if (code >= 51 && code <= 57) return 'drizzle';
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if (code >= 95) return 'storm';
  return 'cloudy';
}
