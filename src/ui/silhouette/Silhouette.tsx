/**
 * Silueta čovjeka koja se "oblači" u odjevne predmete.
 *
 * Dvije komponente:
 *  - SilhouetteFigure: samo crtež (SVG <g>) u koordinatama figure; koristi se kad
 *    ekran dodaje vlastite oznake (npr. strelice na naslovnoj).
 *  - Silhouette: samostalni SVG (npr. pregled u Profilu).
 *
 * Spol bira oblik tijela, omjer nogu i trupa mijenja proporcije (geometry.ts),
 * a boje i oblici odjeće dolaze iz komada (colorHex + styleVariant).
 */
import type { Gender, Layer, StyleVariant } from '@/domain';
import { proportions } from './geometry';
import { SHAPES, type Part, type Shape } from './garments';

export interface SilhouetteGarment {
  styleVariant: StyleVariant;
  colorHex: string;
  /** Sloj na tijelu; za ostale zone null. */
  layer: Layer | null;
}

interface FigureProps {
  gender: Gender;
  legTorsoRatio: number;
  garments: readonly SilhouetteGarment[];
}

const SKIN = '#DDD9CE';
const HAIR = '#C4BFB1';
const LAYER_ORDER: Record<Layer, number> = { under: 0, base: 1, mid: 2, outer: 3 };
const INK = '30, 43, 38';

function PartPath({ part, color }: { part: Part; color: string }) {
  switch (part.role) {
    case 'fill':
      return <path d={part.d} fill={color} stroke={`rgba(${INK}, 0.4)`} strokeWidth={1.5} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />;
    case 'shade':
      return <path d={part.d} fill={`rgba(${INK}, 0.14)`} />;
    case 'line':
      return <path d={part.d} fill="none" stroke={`rgba(${INK}, 0.35)`} strokeWidth={1.2} vectorEffect="non-scaling-stroke" />;
    case 'sole':
      return <path d={part.d} fill="#F0EEE8" />;
  }
}

export function Parts({ shape, color }: { shape: Shape; color: string }) {
  return (
    <>
      {shape.parts.map((part, i) => (
        <PartPath key={i} part={part} color={color} />
      ))}
    </>
  );
}

function Body({ gender }: { gender: Gender }) {
  return gender === 'female' ? (
    <>
      <path d="M43 34 Q43 10 64 10 Q85 10 85 34 L88 72 Q80 78 76 62 L52 62 Q48 78 40 72 Z" fill={HAIR} />
      <rect x="56" y="50" width="16" height="20" rx="6" fill={SKIN} />
      <circle cx="64" cy="36" r="21" fill={SKIN} />
    </>
  ) : (
    <>
      <rect x="56" y="50" width="16" height="20" rx="6" fill={SKIN} />
      <circle cx="64" cy="36" r="21" fill={SKIN} />
      <path d="M43 31 Q44 12 64 12 Q84 12 85 31 Q78 22 64 22 Q50 22 43 31 Z" fill={HAIR} />
    </>
  );
}

function Torso({ gender }: { gender: Gender }) {
  return gender === 'female' ? (
    <>
      <path d="M34 82 Q44 66 56 64 L72 64 Q84 66 94 82 L86 140 Q82 152 84 172 Q90 188 92 204 L36 204 Q38 188 44 172 Q46 152 42 140 Z" fill={SKIN} />
      <path d="M36 88 L26 160 L24 214 M92 88 L102 160 L104 214" fill="none" stroke={SKIN} strokeWidth={13} strokeLinecap="round" strokeLinejoin="round" />
    </>
  ) : (
    <>
      <path d="M30 82 Q42 66 56 64 L72 64 Q86 66 98 82 L88 152 L90 202 L38 202 L40 152 Z" fill={SKIN} />
      <path d="M32 88 L22 160 L20 218 M96 88 L106 160 L108 218" fill="none" stroke={SKIN} strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" />
    </>
  );
}

function Legs({ gender }: { gender: Gender }) {
  return gender === 'female' ? (
    <path d="M36 202 L63 202 L60 290 Q59 322 58 362 L44 362 Q42 322 43 290 Z M92 202 L65 202 L68 290 Q69 322 70 362 L84 362 Q86 322 85 290 Z" fill={SKIN} />
  ) : (
    <path d="M38 198 L63 198 L60 290 Q59 322 58 362 L44 362 Q42 322 43 290 Z M90 198 L65 198 L68 290 Q69 322 70 362 L84 362 Q86 322 85 290 Z" fill={SKIN} />
  );
}

export function SilhouetteFigure({ gender, legTorsoRatio, garments }: FigureProps) {
  const prop = proportions(legTorsoRatio);
  const shapes = garments.map((g) => ({ g, shape: SHAPES[g.styleVariant] }));

  const bodyGarments = shapes
    .filter((e): e is { g: SilhouetteGarment; shape: Extract<Shape, { type: 'body' }> } => e.shape.type === 'body')
    .sort((a, b) => LAYER_ORDER[a.g.layer ?? 'base'] - LAYER_ORDER[b.g.layer ?? 'base']);
  const legsGarment = shapes.find((e) => e.shape.type === 'legs');
  const feetGarment = shapes.find((e) => e.shape.type === 'foot');
  const accessories = shapes.filter((e): e is { g: SilhouetteGarment; shape: Extract<Shape, { type: 'accessory' }> } => e.shape.type === 'accessory');

  return (
    <>
      <Body gender={gender} />
      <g transform={prop.upper}>
        <Torso gender={gender} />
      </g>
      <g transform={prop.lower}>
        <Legs gender={gender} />
      </g>

      {legsGarment && legsGarment.shape.type === 'legs' && (
        <svg x={35} y={prop.pantsY} width={58} height={prop.pantsH * legsGarment.shape.heightFactor} viewBox="0 0 100 100" preserveAspectRatio="none">
          <Parts shape={legsGarment.shape} color={legsGarment.g.colorHex} />
        </svg>
      )}

      <g transform={prop.upper}>
        {bodyGarments.map(({ g, shape }, i) => (
          <svg key={`${g.styleVariant}-${i}`} x={shape.box.x} y={shape.box.y} width={shape.box.w} height={shape.box.h} viewBox="0 0 100 100" preserveAspectRatio="none">
            <Parts shape={shape} color={g.colorHex} />
          </svg>
        ))}
        {accessories
          .filter((e) => e.shape.follows === 'torso')
          .map(({ g, shape }, i) => (
            <Parts key={i} shape={shape} color={g.colorHex} />
          ))}
      </g>

      {feetGarment && feetGarment.shape.type === 'foot' && (
        <g transform={prop.shoes}>
          <Parts shape={feetGarment.shape} color={feetGarment.g.colorHex} />
          <g transform="translate(128 0) scale(-1 1)">
            <Parts shape={feetGarment.shape} color={feetGarment.g.colorHex} />
          </g>
        </g>
      )}

      {accessories
        .filter((e) => e.shape.follows === 'static')
        .map(({ g, shape }, i) => (
          <Parts key={i} shape={shape} color={g.colorHex} />
        ))}
    </>
  );
}

interface SilhouetteProps extends FigureProps {
  /** Pristupačan opis slike. */
  label: string;
  width?: number;
  height?: number;
}

/** Samostalna silueta (izrezana na figuru). */
export function Silhouette({ label, width = 80, height = 278, ...figure }: SilhouetteProps) {
  return (
    <svg width={width} height={height} viewBox="8 6 112 390" role="img" aria-label={label}>
      <SilhouetteFigure {...figure} />
    </svg>
  );
}
