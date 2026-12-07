/** Formatiranje za prikaz (hrvatski). Čiste funkcije, bez React-a. */
import type { DayString } from '@/domain';

const dayFormat = new Intl.DateTimeFormat('hr-HR', { weekday: 'long', day: 'numeric', month: 'long' });
const moneyFormat = new Intl.NumberFormat('hr-HR', { style: 'currency', currency: 'EUR' });

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** "2026-11-30" -> "Ponedjeljak, 30. studenoga" */
export function formatDayLong(day: DayString): string {
  const [y = 0, m = 1, d = 1] = day.split('-').map(Number);
  return capitalize(dayFormat.format(new Date(y, m - 1, d)));
}

/** "2026-11-30" -> "30. 11. 2026.", "2026-01-05" -> "5. 1. 2026." (hrvatski zapis bez vodećih nula) */
export function formatDayShort(day: DayString): string {
  const [y = 0, m = 1, d = 1] = day.split('-').map(Number);
  return `${d}. ${m}. ${y}.`;
}

/** 2050 -> "20,50 €" */
export function formatMoney(cents: number | null): string {
  return cents === null ? '—' : moneyFormat.format(cents / 100);
}

/** "Prepoznat 1 komad", "Prepoznata 3 komada", "Prepoznato 5 komada", "Prepoznat 21 komad"… */
export function formatRecognized(n: number): string {
  const lastTwo = n % 100;
  const last = n % 10;
  if (last === 1 && lastTwo !== 11) return `Prepoznat ${n} komad`;
  if (last >= 2 && last <= 4 && !(lastTwo >= 12 && lastTwo <= 14)) return `Prepoznata ${n} komada`;
  return `Prepoznato ${n} komada`;
}

/** 1 slika, 2 slike, 5 slika, 12 slika, 21 slika, 22 slike… */
export function formatPhotos(n: number): string {
  const lastTwo = n % 100;
  const last = n % 10;
  return `${n} ${last >= 2 && last <= 4 && !(lastTwo >= 12 && lastTwo <= 14) ? 'slike' : 'slika'}`;
}

/** 1 dan, 2 dana, 5 dana, 21 dan… */
export function formatDays(n: number): string {
  const lastTwo = n % 100;
  const last = n % 10;
  return `${n} ${last === 1 && lastTwo !== 11 ? 'dan' : 'dana'}`;
}
