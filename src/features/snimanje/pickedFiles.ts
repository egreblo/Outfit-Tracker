import type { ChangeEvent } from 'react';

/**
 * Datoteke koje je korisnik odabrao u <input type="file">. Polje se isprazni da se ista datoteka
 * može odabrati ponovno (inače preglednik ne bi javio promjenu).
 */
export function takePickedFiles(event: ChangeEvent<HTMLInputElement>): File[] {
  const files = Array.from(event.target.files ?? []);
  event.target.value = '';
  return files;
}
