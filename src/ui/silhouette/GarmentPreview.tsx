import type { StyleVariant } from '@/domain';
import { SHAPES } from './garments';
import { Parts } from './Silhouette';

/** Koji dio koordinatnog prostora treba prikazati za oblike koji nisu u okviru 100x100. */
const VIEW_BOXES: Partial<Record<StyleVariant, string>> = {
  sneakers: '20 326 56 66',
  boots: '20 326 56 66',
  shoes: '20 326 56 66',
  cap: '26 0 80 34',
  hat: '26 0 80 34',
  scarf: '36 48 60 62',
  belt: '30 146 68 20',
};

/** Mali pregled vektorskog oblika odjeće u zadanoj boji (za odabir "izgleda"). */
export function GarmentPreview({ variant, colorHex, size = 52 }: { variant: StyleVariant; colorHex: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox={VIEW_BOXES[variant] ?? '0 0 100 100'} aria-hidden="true">
      <Parts shape={SHAPES[variant]} color={colorHex} />
    </svg>
  );
}
