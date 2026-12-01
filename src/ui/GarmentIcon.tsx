import type { ReactNode } from 'react';
import type { GarmentKind } from '@/domain';

const SHIRT = (
  <path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z" />
);
const JACKET = <path d="M9 3 4 6l-2 6 3 1v8h14v-8l3-1-2-6-5-3-3 3z" />;
const SHOE = <path d="M3 17c0-2.5 1-4 3-4l3-1.5 2 2h4c3 0 6 1 6 3.5V18H3z" />;
const PANTS = <path d="M7 3h10l1.5 18h-5L12 9l-1.5 12h-5z" />;

/** Mala ikona za svaku vrstu odjeće (za pločice u ormaru, generatoru…). */
const KIND_ICONS: Record<GarmentKind, ReactNode> = {
  cap: <path d="M4 16a8 8 0 0 1 16 0H4zM2 16h20" />,
  hat: <path d="M3 15h18M7 15V9a5 5 0 0 1 10 0v6" />,
  scarf: (
    <>
      <path d="M8 4h8a3 3 0 0 1 3 3v2a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3z" />
      <path d="M9 12v8l2-1.5 2 1.5v-8" />
    </>
  ),
  undershirt: SHIRT,
  tshirt: SHIRT,
  shirt: SHIRT,
  sweater: SHIRT,
  hoodie: SHIRT,
  vest: JACKET,
  jacket: JACKET,
  coat: JACKET,
  dress: <path d="M9 2h6l1 7 3 13H5L8 9z" />,
  belt: <path d="M3 9h18v6H3zM10 9v6M14 9v6" />,
  trousers: PANTS,
  jeans: PANTS,
  shorts: <path d="M7 3h10l1 9-5 1-1-4-1 4-5-1z" />,
  skirt: <path d="M8 3h8l4 17H4z" />,
  sneakers: SHOE,
  boots: <path d="M8 3h6v8l6 3v4H4v-4l4-2z" />,
  shoes: SHOE,
};

export function GarmentIcon({ kind, size = 34 }: { kind: GarmentKind; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {KIND_ICONS[kind]}
    </svg>
  );
}
