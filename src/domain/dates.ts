/**
 * Rad s kalendarskim danima.
 *
 * Dan je običan tekst oblika "2026-11-30" (lokalni kalendarski dan korisnika).
 * Funkcije NIKAD ne čitaju trenutno vrijeme same — "danas" im se prosljeđuje.
 * Zato su deterministične i lako se testiraju.
 */
import type { Season } from './vocabulary';

export type DayString = string;

const DAY_MS = 24 * 60 * 60 * 1000;

/** Date -> "YYYY-MM-DD" u lokalnom vremenu. */
export function toDay(date: Date): DayString {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function toUtcMs(day: DayString): number {
  const [y = 0, m = 1, d = 1] = day.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

export function addDays(day: DayString, days: number): DayString {
  const date = new Date(toUtcMs(day) + days * DAY_MS);
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
}

/** Broj dana od `from` do `to` (negativno ako je `to` ranije). */
export function daysBetween(from: DayString, to: DayString): number {
  return Math.round((toUtcMs(to) - toUtcMs(from)) / DAY_MS);
}

/** Godišnje doba za sjevernu hemisferu (hrvatski kalendar). */
export function seasonOf(day: DayString): Season {
  const month = Number(day.split('-')[1]);
  if (month >= 3 && month <= 5) return 'spring';
  if (month >= 6 && month <= 8) return 'summer';
  if (month >= 9 && month <= 11) return 'autumn';
  return 'winter';
}

/** ISO vremenska oznaka (npr. createdAt) -> dan. */
export function dayOfTimestamp(iso: string): DayString {
  return iso.slice(0, 10);
}
