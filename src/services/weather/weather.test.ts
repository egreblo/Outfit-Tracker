import { describe, expect, it } from 'vitest';
import { createOpenMeteo, parseForecast } from './openMeteo';
import { wmoToCondition } from './wmo';

describe('weather servis', () => {
  it('wmoToCondition grupira kodove', () => {
    expect(wmoToCondition(0)).toBe('clear');
    expect(wmoToCondition(3)).toBe('cloudy');
    expect(wmoToCondition(45)).toBe('fog');
    expect(wmoToCondition(53)).toBe('drizzle');
    expect(wmoToCondition(63)).toBe('rain');
    expect(wmoToCondition(81)).toBe('rain');
    expect(wmoToCondition(73)).toBe('snow');
    expect(wmoToCondition(95)).toBe('storm');
  });

  it('parseForecast mapira odgovor Open-Meteo u domenski oblik', () => {
    const weather = parseForecast({
      current: { temperature_2m: 5.6, apparent_temperature: 2.2, wind_speed_10m: 24.4, weather_code: 63 },
      daily: { temperature_2m_max: [8.1], temperature_2m_min: [3.4], precipitation_probability_max: [80] },
    });
    expect(weather).toEqual({
      temperatureC: 6,
      apparentC: 2,
      windKmh: 24,
      precipitationProbability: 80,
      condition: 'rain',
      minC: 3,
      maxC: 8,
    });
  });

  it('forecast i searchPlace zovu pravi URL (lažni fetch)', async () => {
    const urls: string[] = [];
    const fakeFetch = (async (url: string) => {
      urls.push(url);
      const body = url.includes('geocoding')
        ? { results: [{ name: 'Split', country: 'Hrvatska', latitude: 43.5, longitude: 16.4 }] }
        : {
            current: { temperature_2m: 10, apparent_temperature: 9, wind_speed_10m: 5, weather_code: 1 },
            daily: { temperature_2m_max: [12], temperature_2m_min: [6], precipitation_probability_max: [null] },
          };
      return { ok: true, status: 200, json: async () => body } as Response;
    }) as unknown as typeof fetch;

    const provider = createOpenMeteo(fakeFetch);
    expect((await provider.forecast(43.5, 16.4)).precipitationProbability).toBe(0);
    expect(await provider.searchPlace('Split')).toEqual([{ name: 'Split', country: 'Hrvatska', latitude: 43.5, longitude: 16.4 }]);
    expect(await provider.searchPlace('a')).toEqual([]);
    expect(urls[0]).toContain('latitude=43.5');
    expect(urls[1]).toContain('name=Split');
  });
});
