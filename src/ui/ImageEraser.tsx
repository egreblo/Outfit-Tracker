/**
 * Uređivač slike: prstom (ili mišem) se briše dio slike koji je pozadina. Gumica ima podesivu veličinu,
 * zadnji potez se može poništiti, a "Spremi" daje novu sliku (prozirnu tamo gdje je obrisano, bez
 * suvišnih prozirnih rubova).
 *
 * Pravila (preračunavanje dodira, zumiranje, crtanje poteza, rezanje rubova) su u lib/eraser.ts i imaju testove.
 * Ovdje je samo ono što ovisi o pregledniku: platno, dodiri i prikaz.
 *
 * Kako radi poništavanje: izvorna slika se čuva nepromijenjena, a svaki potez gumice je zapis (promjer + točke).
 * Poništavanje izbaci zadnji zapis i platno se iznova nacrta: izvorna slika pa preostali potezi.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  BRUSH,
  IDENTITY_VIEW,
  MAX_WORKING_SIDE,
  TRIM_PADDING,
  brushSizeInImage,
  clampView,
  containSize,
  contentOrigin,
  fitWithin,
  padBounds,
  paintDot,
  paintSegment,
  paintStroke,
  pinch,
  toImagePoint,
  visibleBounds,
  wheelZoomFactor,
  zoomAround,
  type Point,
  type Rect,
  type Size,
  type Stroke,
  type View,
} from '@/lib/eraser';
import { Icon } from './Icon';
import { useOverlay } from './useOverlay';
import styles from './ImageEraser.module.css';

interface ImageEraserProps {
  /** Adresa slike koja se uređuje (npr. privremena adresa izrezane slike). */
  src: string;
  /** Poziva se s novom slikom. Ako baci grešku, uređivač ostaje otvoren i prikazuje je. */
  onSave: (image: Blob) => Promise<void> | void;
  onCancel: () => void;
}

type Phase = 'loading' | 'ready' | 'error';

/** Razmak slike od ruba prozora. */
const STAGE_MARGIN = 8;

/** Platno → slika bez prozirnih rubova; null kad je sve obrisano. */
async function exportTrimmed(canvas: HTMLCanvasElement): Promise<Blob | null> {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Platno nije dostupno.');
  const { width, height } = canvas;
  const visible = visibleBounds(ctx.getImageData(0, 0, width, height).data, width, height);
  if (!visible) return null;
  const crop = padBounds(visible, TRIM_PADDING, { width, height });
  const out = document.createElement('canvas');
  out.width = crop.width;
  out.height = crop.height;
  out.getContext('2d')?.drawImage(canvas, crop.x, crop.y, crop.width, crop.height, 0, 0, crop.width, crop.height);
  return new Promise((resolve, reject) => {
    out.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Slika se nije mogla spremiti.'))), 'image/webp', 0.9);
  });
}

export function ImageEraser({ src, onSave, onCancel }: ImageEraserProps) {
  const [phase, setPhase] = useState<Phase>('loading');
  /** Veličina slike koja se uređuje (u pikselima platna). */
  const [image, setImage] = useState<Size | null>(null);
  /** Veličina prozora u kojem se slika prikazuje. */
  const [stage, setStage] = useState<Size | null>(null);
  const [view, setView] = useState<View>(IDENTITY_VIEW);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  /** Promjer gumice na ekranu. */
  const [brush, setBrush] = useState<number>(BRUSH.initial);
  /** Dok se vuče klizač, u sredini se prikazuje krug prave veličine gumice. */
  const [sizing, setSizing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  /** Izvorna slika; platno se uvijek crta iznova od nje. */
  const baseRef = useRef<ImageBitmap | null>(null);
  /** Prsti (ili miš) koji su trenutno na prozoru, kao točke prozora. */
  const pointers = useRef(new Map<number, Point>());
  /** Potez koji je u tijeku, s položajem platna na ekranu u trenutku kad je počeo. */
  const drawing = useRef<{ stroke: Stroke; rect: Rect } | null>(null);

  /** Crta platno iznova: izvorna slika, pa zadani potezi gumicom. */
  const repaint = useCallback((list: readonly Stroke[]) => {
    const canvas = canvasRef.current;
    const base = baseRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !base || !ctx) return;
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(base, 0, 0, canvas.width, canvas.height);
    ctx.globalCompositeOperation = 'destination-out';
    for (const stroke of list) paintStroke(ctx, stroke);
    ctx.globalCompositeOperation = 'source-over';
  }, []);

  // Učitavanje slike. fetch (a ne <img>) jer se tako dobiju podaci koje je moguće i spremiti natrag.
  useEffect(() => {
    let cancelled = false;
    let bitmap: ImageBitmap | null = null;
    void (async () => {
      try {
        const response = await fetch(src);
        if (!response.ok) throw new Error('Slika nije dostupna.');
        bitmap = await createImageBitmap(await response.blob());
        const canvas = canvasRef.current;
        if (cancelled || !canvas) {
          bitmap.close();
          return;
        }
        const size = fitWithin({ width: bitmap.width, height: bitmap.height }, MAX_WORKING_SIDE);
        canvas.width = size.width;
        canvas.height = size.height;
        baseRef.current = bitmap;
        repaint([]);
        setImage(size);
        setPhase('ready');
      } catch {
        if (!cancelled) setPhase('error');
      }
    })();
    return () => {
      cancelled = true;
      baseRef.current = null;
      bitmap?.close();
    };
  }, [src, repaint]);

  // Veličina prozora (i pri okretanju uređaja).
  useEffect(() => {
    const element = stageRef.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setStage({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  /** Veličina slike u prozoru pri zumiranju 1. */
  const fit = useMemo(() => (image && stage ? containSize(image, stage, STAGE_MARGIN) : null), [image, stage]);
  const shown = fit && stage ? clampView(view, stage, fit) : IDENTITY_VIEW;

  // Kotačić miša zumira (mora biti izvorni slušatelj: React ne dopušta preventDefault na kotačiću).
  useEffect(() => {
    const element = stageRef.current;
    if (!element || !fit || !stage) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const box = element.getBoundingClientRect();
      const origin = contentOrigin(stage, fit);
      const anchor = { x: event.clientX - box.left - origin.x, y: event.clientY - box.top - origin.y };
      setView((current) => clampView(zoomAround(current, wheelZoomFactor(event.deltaY), anchor), stage, fit));
    };
    element.addEventListener('wheel', onWheel, { passive: false });
    return () => element.removeEventListener('wheel', onWheel);
  }, [fit, stage]);

  /** Mjesto dodira kao točka prozora (od gornjeg lijevog kuta slike u prozoru). */
  function windowPoint(event: { clientX: number; clientY: number }): Point | null {
    const element = stageRef.current;
    if (!element || !fit || !stage) return null;
    const box = element.getBoundingClientRect();
    const origin = contentOrigin(stage, fit);
    return { x: event.clientX - box.left - origin.x, y: event.clientY - box.top - origin.y };
  }

  /** Krug koji prati prst (miš) i pokazuje veličinu gumice. */
  function placeCursor(event: { clientX: number; clientY: number }, visible: boolean) {
    const cursor = cursorRef.current;
    const element = stageRef.current;
    if (!cursor || !element) return;
    const box = element.getBoundingClientRect();
    cursor.style.transform = `translate(${event.clientX - box.left - brush / 2}px, ${event.clientY - box.top - brush / 2}px)`;
    cursor.style.opacity = visible ? '1' : '0';
  }

  function beginStroke(event: ReactPointerEvent<HTMLDivElement>) {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const rect = canvas.getBoundingClientRect(); // već uključuje zumiranje i pomak
    const size = { width: canvas.width, height: canvas.height };
    const stroke: Stroke = { size: brushSizeInImage(brush, rect, size), points: [toImagePoint(event.clientX, event.clientY, rect, size)] };
    drawing.current = { stroke, rect };
    ctx.globalCompositeOperation = 'destination-out';
    paintDot(ctx, stroke.size, stroke.points[0] as Point);
    ctx.globalCompositeOperation = 'source-over';
  }

  function extendStroke(event: ReactPointerEvent<HTMLDivElement>) {
    const active = drawing.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!active || !canvas || !ctx) return;
    const size = { width: canvas.width, height: canvas.height };
    // Preglednici koji to mogu daju i međutočke brzog pokreta, pa linija ne ispadne izlomljena.
    const coalesced = event.nativeEvent.getCoalescedEvents?.() ?? [];
    const samples = coalesced.length > 0 ? coalesced : [event.nativeEvent];
    ctx.globalCompositeOperation = 'destination-out';
    for (const sample of samples) {
      const next = toImagePoint(sample.clientX, sample.clientY, active.rect, size);
      const last = active.stroke.points[active.stroke.points.length - 1];
      if (last) paintSegment(ctx, active.stroke.size, last, next);
      active.stroke.points.push(next);
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  function commitStroke() {
    const active = drawing.current;
    drawing.current = null;
    if (active) setStrokes((current) => [...current, active.stroke]);
  }

  /** Drugi prst znači zumiranje, a ne brisanje: potez koji je upravo počeo se odbacuje. */
  function cancelStroke() {
    if (!drawing.current) return;
    drawing.current = null;
    repaint(strokes);
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (phase !== 'ready' || busy || (event.pointerType === 'mouse' && event.button !== 0)) return;
    const point = windowPoint(event);
    if (!point) return;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Umjetno izazvan događaj nema stvarni pokazivač koji bi se mogao "uhvatiti"; dovoljno je bez toga.
    }
    pointers.current.set(event.pointerId, point);
    if (pointers.current.size === 1) beginStroke(event);
    else cancelStroke();
    placeCursor(event, true);
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType === 'mouse' || pointers.current.has(event.pointerId)) placeCursor(event, true);
    if (!pointers.current.has(event.pointerId)) return;
    const point = windowPoint(event);
    if (!point || !fit || !stage) return;

    const ids = [...pointers.current.keys()].slice(0, 2);
    const before = ids.map((id) => pointers.current.get(id));
    pointers.current.set(event.pointerId, point);
    if (pointers.current.size >= 2) {
      const after = ids.map((id) => pointers.current.get(id));
      const [a, b] = before;
      const [c, d] = after;
      if (a && b && c && d) setView((current) => clampView(pinch(current, [a, b], [c, d]), stage, fit));
    } else {
      extendStroke(event);
    }
  }

  function handlePointerEnd(event: ReactPointerEvent<HTMLDivElement>) {
    if (!pointers.current.delete(event.pointerId)) return;
    if (pointers.current.size === 0) {
      commitStroke();
      placeCursor(event, event.pointerType === 'mouse');
    }
  }

  function handlePointerLeave(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType === 'mouse' && pointers.current.size === 0) placeCursor(event, false);
  }

  function undo() {
    if (strokes.length === 0 || drawing.current) return;
    const remaining = strokes.slice(0, -1);
    repaint(remaining);
    setStrokes(remaining);
  }

  async function save() {
    const canvas = canvasRef.current;
    if (!canvas || busy || strokes.length === 0) return;
    setBusy(true);
    setMessage(null);
    try {
      const result = await exportTrimmed(canvas);
      if (!result) {
        setMessage('Cijela je slika obrisana. Poništi zadnji potez ili odustani.');
        return;
      }
      await onSave(result);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Spremanje nije uspjelo.');
    } finally {
      setBusy(false);
    }
  }

  function requestCancel() {
    if (busy) return;
    if (strokes.length > 0 && !window.confirm('Odbaciti izmjene slike?')) return;
    onCancel();
  }

  useOverlay({ onEscape: requestCancel });

  return createPortal(
    <div className={styles.root} role="dialog" aria-modal="true" aria-label="Brisanje pozadine">
      <header className={styles.top}>
        <button type="button" className={styles.cancel} onClick={requestCancel} disabled={busy}>
          Odustani
        </button>
        <h2 className={styles.title}>Brisanje pozadine</h2>
        <button type="button" className={styles.save} onClick={() => void save()} disabled={busy || strokes.length === 0 || phase !== 'ready'}>
          {busy ? 'Spremam…' : 'Spremi'}
        </button>
      </header>

      <div
        ref={stageRef}
        className={styles.stage}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onPointerLeave={handlePointerLeave}
      >
        <div
          className={styles.content}
          style={fit ? { width: fit.width, height: fit.height, transform: `translate(${shown.x}px, ${shown.y}px) scale(${shown.scale})` } : { display: 'none' }}
        >
          <canvas ref={canvasRef} className={styles.canvas} />
        </div>
        <div ref={cursorRef} className={styles.cursor} style={{ width: brush, height: brush }} aria-hidden="true" />
        {sizing && <div className={styles.sizePreview} style={{ width: brush, height: brush }} aria-hidden="true" />}
        {phase === 'loading' && <p className={styles.status}>Učitavam sliku…</p>}
        {phase === 'error' && (
          <p className={styles.status} role="alert">
            Slika se ne može učitati za uređivanje.
          </p>
        )}
      </div>

      <footer className={styles.bottom}>
        <div className={styles.sizeRow}>
          <label htmlFor="eraser-size" className={styles.sizeLabel}>
            Veličina gumice
          </label>
          <input
            id="eraser-size"
            type="range"
            className={styles.slider}
            min={BRUSH.min}
            max={BRUSH.max}
            step={BRUSH.step}
            value={brush}
            onChange={(event) => setBrush(Number(event.target.value))}
            onPointerDown={() => setSizing(true)}
            onPointerUp={() => setSizing(false)}
            onPointerCancel={() => setSizing(false)}
            onKeyDown={() => setSizing(true)}
            onKeyUp={() => setSizing(false)}
            onBlur={() => setSizing(false)}
          />
        </div>
        <div className={styles.actions}>
          <button type="button" className={styles.undo} onClick={undo} disabled={strokes.length === 0 || busy}>
            <Icon name="undo" size={18} />
            Poništi
          </button>
          <p className={styles.hint}>Prijeđi prstom preko pozadine. Dva prsta: zumiranje i pomicanje.</p>
        </div>
        {message && (
          <p className={styles.message} role="alert">
            {message}
          </p>
        )}
      </footer>
    </div>,
    document.body,
  );
}
