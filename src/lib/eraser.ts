/**
 * Čista logika uređivača slike s gumicom (bez DOM-a, pa se lako testira, vidi eraser.test.ts).
 * Dodiri i crtanje po platnu su u ui/ImageEraser.tsx; ovdje su samo pravila: preračunavanje dodira u
 * piksele slike, zumiranje i pomicanje, crtanje poteza gumice i granice vidljivog dijela slike.
 *
 * Koordinate:
 *  - "točka slike": piksel platna, od 0 do širine/visine slike;
 *  - "točka prozora": mjeri se od gornjeg lijevog kuta slike kakva je složena u prozoru prije zumiranja
 *    (tako se pomak i zumiranje računaju neovisno o veličini prozora).
 */

export interface Point {
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

export interface Rect extends Size {
  left: number;
  top: number;
}

export interface Bounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Jedan potez gumice: promjer u pikselima slike i točke kroz koje je prešao prst. */
export interface Stroke {
  size: number;
  points: Point[];
}

/** Pogled na sliku: scale 1 = cijela slika u prozoru; x i y su pomak u pikselima ekrana. */
export interface View {
  scale: number;
  x: number;
  y: number;
}

/** Raspon veličine gumice na ekranu (promjer u CSS pikselima). Ovdje se mijenja ponuđena veličina. */
export const BRUSH = { min: 12, max: 120, step: 2, initial: 44 } as const;

/** Najdulja stranica slike koja se uređuje; veće slike se smanjuju (memorija i brzina). */
export const MAX_WORKING_SIDE = 1600;

export const MIN_SCALE = 1;
export const MAX_SCALE = 8;
export const IDENTITY_VIEW: View = { scale: 1, x: 0, y: 0 };

/** Piksel je "vidljiv" ako mu je neprozirnost veća od ovoga (kao pri uklanjanju pozadine). */
export const VISIBLE_ALPHA = 24;
/** Razmak oko vidljivog dijela pri rezanju prozirnih rubova (kao pri uklanjanju pozadine). */
export const TRIM_PADDING = 8;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/* --- Veličine ------------------------------------------------------------------ */

/** Smanjuje veličinu tako da dulja stranica nije veća od `maxSide` (čuva omjer, nikad ne povećava). */
export function fitWithin(size: Size, maxSide: number): Size {
  const factor = Math.min(1, maxSide / Math.max(size.width, size.height));
  return { width: Math.max(1, Math.round(size.width * factor)), height: Math.max(1, Math.round(size.height * factor)) };
}

/** Najveća veličina istog omjera koja stane u okvir (uz razmak `margin` sa svake strane); i povećava. */
export function containSize(content: Size, box: Size, margin = 0): Size {
  const availableWidth = Math.max(1, box.width - 2 * margin);
  const availableHeight = Math.max(1, box.height - 2 * margin);
  const factor = Math.min(availableWidth / content.width, availableHeight / content.height);
  return { width: content.width * factor, height: content.height * factor };
}

/** Gdje je gornji lijevi kut sadržaja kad je u okviru centriran. */
export function contentOrigin(box: Size, content: Size): Point {
  return { x: (box.width - content.width) / 2, y: (box.height - content.height) / 2 };
}

/* --- Dodir → slika ---------------------------------------------------------------- */

/** Točka na ekranu → točka slike. `rect` je trenutni položaj platna na ekranu (već s zumiranjem). */
export function toImagePoint(clientX: number, clientY: number, rect: Rect, image: Size): Point {
  return { x: ((clientX - rect.left) * image.width) / rect.width, y: ((clientY - rect.top) * image.height) / rect.height };
}

/** Promjer gumice zadan na ekranu → promjer u pikselima slike (gumica na ekranu ostaje iste veličine pri zumiranju). */
export function brushSizeInImage(screenSize: number, rect: Rect, image: Size): number {
  return (screenSize * image.width) / rect.width;
}

/* --- Zumiranje i pomicanje ------------------------------------------------------- */

/** Zumira tako da točka `anchor` (točka prozora) ostane na istom mjestu. */
export function zoomAround(view: View, factor: number, anchor: Point): View {
  const scale = clamp(view.scale * factor, MIN_SCALE, MAX_SCALE);
  const ratio = scale / view.scale;
  return { scale, x: anchor.x - (anchor.x - view.x) * ratio, y: anchor.y - (anchor.y - view.y) * ratio };
}

const midpoint = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** Dva prsta: razmak među njima zumira, a pomak njihove sredine pomiče sliku. Točke su točke prozora. */
export function pinch(view: View, from: readonly [Point, Point], to: readonly [Point, Point]): View {
  const before = distance(from[0], from[1]);
  const after = distance(to[0], to[1]);
  const start = midpoint(from[0], from[1]);
  const end = midpoint(to[0], to[1]);
  const zoomed = before < 1 ? view : zoomAround(view, after / before, start);
  return { scale: zoomed.scale, x: zoomed.x + (end.x - start.x), y: zoomed.y + (end.y - start.y) };
}

/** Koliko se zumira jednim pomakom kotačića miša (prema gore povećava). */
export function wheelZoomFactor(deltaY: number): number {
  return Math.exp(-deltaY * 0.0015);
}

function clampAxis(offset: number, boxLength: number, contentLength: number, scale: number): number {
  const shown = contentLength * scale;
  if (shown <= boxLength) return (contentLength - shown) / 2; // manje od prozora: ostaje centrirano
  const origin = (boxLength - contentLength) / 2;
  return clamp(offset, boxLength - shown - origin, -origin); // veće: ne može se izvući iz prozora
}

/** Drži sliku u prozoru: manju od prozora centrira, a veću ne da pomaknuti preko ruba. */
export function clampView(view: View, box: Size, content: Size): View {
  const scale = clamp(view.scale, MIN_SCALE, MAX_SCALE);
  return { scale, x: clampAxis(view.x, box.width, content.width, scale), y: clampAxis(view.y, box.height, content.height, scale) };
}

/* --- Crtanje gumice ------------------------------------------------------------------ */

/**
 * Samo ono što gumica treba od platna (može i lažni objekt u testu).
 * Crta se u načinu "destination-out" koji postavlja pozivatelj: crtanje tada briše, pa boja nije važna.
 */
export type BrushContext = Pick<
  CanvasRenderingContext2D,
  'beginPath' | 'arc' | 'fill' | 'moveTo' | 'lineTo' | 'stroke' | 'lineWidth' | 'lineCap' | 'lineJoin' | 'fillStyle' | 'strokeStyle'
>;

function prepareBrush(ctx: BrushContext, size: number) {
  ctx.lineWidth = size;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.fillStyle = '#000';
  ctx.strokeStyle = '#000';
}

/** Dodir bez povlačenja briše krug. */
export function paintDot(ctx: BrushContext, size: number, at: Point) {
  prepareBrush(ctx, size);
  ctx.beginPath();
  ctx.arc(at.x, at.y, size / 2, 0, Math.PI * 2);
  ctx.fill();
}

/** Jedan odsječak poteza (dok prst još klizi). */
export function paintSegment(ctx: BrushContext, size: number, from: Point, to: Point) {
  prepareBrush(ctx, size);
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(to.x, to.y);
  ctx.stroke();
}

/** Cijeli potez (pri ponovnom crtanju nakon poništavanja). */
export function paintStroke(ctx: BrushContext, stroke: Stroke) {
  const [first, ...rest] = stroke.points;
  if (!first) return;
  paintDot(ctx, stroke.size, first);
  if (rest.length === 0) return;
  prepareBrush(ctx, stroke.size);
  ctx.beginPath();
  ctx.moveTo(first.x, first.y);
  for (const point of rest) ctx.lineTo(point.x, point.y);
  ctx.stroke();
}

/* --- Vidljivi dio slike -------------------------------------------------------------- */

/** Najmanji pravokutnik koji obuhvaća sve vidljive piksele (RGBA podaci); null ako je sve prozirno. */
export function visibleBounds(rgba: ArrayLike<number>, width: number, height: number, threshold = VISIBLE_ALPHA): Bounds | null {
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if ((rgba[(y * width + x) * 4 + 3] ?? 0) > threshold) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  return maxX < 0 ? null : { x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1 };
}

/** Povećava pravokutnik za `padding` sa svake strane, ali ga drži unutar slike. */
export function padBounds(bounds: Bounds, padding: number, image: Size): Bounds {
  const x = Math.max(0, bounds.x - padding);
  const y = Math.max(0, bounds.y - padding);
  const right = Math.min(image.width, bounds.x + bounds.width + padding);
  const bottom = Math.min(image.height, bounds.y + bounds.height + padding);
  return { x, y, width: right - x, height: bottom - y };
}
