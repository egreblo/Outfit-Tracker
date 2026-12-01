/**
 * Prognoza i pretraga gradova preko Open-Meteo (besplatno, bez ključa).
 *
 * Uvjeti korištenja: nekomercijalno, do 10 000 poziva dnevno, uz navođenje izvora
 * (CC BY 4.0) — zato se u Profilu prikazuje "Podaci o vremenu: Open-Meteo.com".
 * Za komercijalnu uporabu treba plaćeni plan: https://open-meteo.com/en/terms
 */
import type { GeoPlace, Weather, WeatherProvider } from '@/domain';
import { wmoToCondition } from './wmo';

const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';

/** Oblik odgovora koji koristimo (Open-Meteo vraća još puno toga). */
interface ForecastResponse {
  current: {
    temperature_2m: number;
    apparent_temperature: number;
    wind_speed_10m: number;
    weather_code: number;
  };
  daily: {
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_probability_max: Array<number | null>;
  };
}

/** Čista funkcija: JSON odgovor -> domenski Weather (lako se testira). */
export function parseForecast(json: ForecastResponse): Weather {
  return {
    temperatureC: Math.round(json.current.temperature_2m),
    apparentC: Math.round(json.current.apparent_temperature),
    windKmh: Math.round(json.current.wind_speed_10m),
    precipitationProbability: json.daily.precipitation_probability_max[0] ?? 0,
    condition: wmoToCondition(json.current.weather_code),
    minC: Math.round(json.daily.temperature_2m_min[0] ?? json.current.temperature_2m),
    maxC: Math.round(json.daily.temperature_2m_max[0] ?? json.current.temperature_2m),
  };
}

export function createOpenMeteo(fetchFn: typeof fetch = (...args) => fetch(...args)): WeatherProvider {
  return {
    async forecast(latitude, longitude) {
      const params = new URLSearchParams({
        latitude: String(latitude),
        longitude: String(longitude),
        current: 'temperature_2m,apparent_temperature,wind_speed_10m,weather_code',
        daily: 'temperature_2m_max,temperature_2m_min,precipitation_probability_max',
        wind_speed_unit: 'kmh',
        timezone: 'auto',
        forecast_days: '1',
      });
      const response = await fetchFn(`${FORECAST_URL}?${params}`);
      if (!response.ok) throw new Error(`Prognoza nije dostupna (${response.status}).`);
      return parseForecast((await response.json()) as ForecastResponse);
    },

    async searchPlace(query) {
      const name = query.trim();
      if (name.length < 2) return [];
      const params = new URLSearchParams({ name, count: '5', language: 'hr', format: 'json' });
      const response = await fetchFn(`${GEOCODING_URL}?${params}`);
      if (!response.ok) throw new Error(`Pretraga mjesta nije dostupna (${response.status}).`);
      const json = (await response.json()) as { results?: Array<{ name: string; country?: string; latitude: number; longitude: number }> };
      return (json.results ?? []).map(
        (r): GeoPlace => ({ name: r.name, country: r.country ?? '', latitude: r.latitude, longitude: r.longitude }),
      );
    },
  };
}
