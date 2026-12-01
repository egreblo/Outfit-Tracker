/**
 * Silueta "obučena" u outfit + strelice udesno na naziv komada i statistiku.
 * Zone odozgo prema dolje: glava, vrat, tijelo (slojevi), struk, hlače, stopala.
 */
import { Link } from 'react-router-dom';
import type { Gender, Id, Item, ItemStats, Layer } from '@/domain';
import { formatMoney } from '@/lib/format';
import { slotLabel } from '@/i18n/hr';
import { SilhouetteFigure } from '@/ui/silhouette/Silhouette';
import styles from './danas.module.css';

/** Visine (u px, u prostoru crteža) na kojima su strelice pojedinih zona. */
const Y = { head: 24, neck: 56, body: 112, waist: 170, legs: 262, feet: 374 } as const;
const BODY_LAYERS: Layer[] = ['outer', 'mid', 'base', 'under'];
const EMPTY_TEXT: Record<string, string> = {
  head: '+ Dodaj kapu',
  neck: '+ Dodaj šal',
  waist: '+ Dodaj remen',
  outer: '+ Dodaj jaknu',
  mid: '+ Dodaj džemper',
  base: '+ Dodaj majicu',
  under: '+ Dodaj podmajicu',
  legs: 'Nema hlača',
  feet: 'Nema obuće',
};

function statsLine(stat: ItemStats | undefined): string {
  if (!stat) return '';
  return stat.costPerWearCents !== null ? `${stat.wearCount}× · ${formatMoney(stat.costPerWearCents)}/nošenje` : `${stat.wearCount}×`;
}

/** Strelica s točkom na komadu (puna) ili s "+" markerom (prazna zona). */
function Arrow({ x, y, filled }: { x: number; y: number; filled: boolean }) {
  return filled ? (
    <g>
      <circle cx={x} cy={y} r={3.5} fill="#1E2B26" stroke="none" />
      <path d={`M${x + 4} ${y}H158`} />
      <path d={`M154 ${y - 4}l6 4-6 4`} />
    </g>
  ) : (
    <g>
      <circle cx={x} cy={y} r={8} fill="#fff" strokeDasharray="3 3" />
      <path d={`M${x - 4} ${y}h8M${x} ${y - 4}v8`} />
      <path d={`M${x + 8} ${y}H150`} strokeDasharray="3 3" />
      <path d={`M154 ${y - 4}l6 4-6 4`} />
    </g>
  );
}

interface LabelProps {
  top: number;
  title: string;
  item?: Item;
  stat?: ItemStats;
  empty: string;
}

function Label({ top, title, item, stat, empty }: LabelProps) {
  return (
    <Link to={item ? `/artikl/${item.id}` : '/ormar'} className={styles.label} style={{ top }}>
      <span className={styles.zone}>{title}</span>
      {item ? (
        <>
          <span className={styles.itemName}>{item.name}</span>
          <span className={styles.itemStats}>{statsLine(stat)}</span>
        </>
      ) : (
        <span className={styles.itemEmpty}>{empty}</span>
      )}
    </Link>
  );
}

interface OutfitDiagramProps {
  gender: Gender;
  legTorsoRatio: number;
  items: Item[];
  stats: ReadonlyMap<Id, ItemStats>;
}

export function OutfitDiagram({ gender, legTorsoRatio, items, stats }: OutfitDiagramProps) {
  const inZone = (zone: Item['zone']) => items.find((i) => i.zone === zone);
  const head = inZone('head');
  const neck = inZone('neck');
  const waist = inZone('waist');
  const legs = inZone('legs');
  const feet = inZone('feet');
  const body = items.filter((i) => i.zone === 'body');
  const hasBody = body.length > 0;

  // Redovi slojeva na tijelu: prvo popunjeni (od vanjskog prema unutarnjem), zatim prazni.
  const layerRows = BODY_LAYERS.map((layer) => ({ layer, item: body.find((b) => (b.layer ?? 'base') === layer) }));
  const rows = [...layerRows.filter((r) => r.item), ...layerRows.filter((r) => !r.item)];

  const garments = items.map((i) => ({ styleVariant: i.styleVariant, colorHex: i.color.hex, layer: i.layer }));

  return (
    <div className={styles.diagram}>
      <svg width={318} height={404} viewBox="0 0 318 404" role="img" aria-label="Silueta s jučerašnjim outfitom" className={styles.diagramSvg}>
        <SilhouetteFigure gender={gender} legTorsoRatio={legTorsoRatio} garments={garments} />
        <g fill="none" stroke="#8A958F" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
          <Arrow x={96} y={Y.head} filled={Boolean(head)} />
          <Arrow x={96} y={Y.neck} filled={Boolean(neck)} />
          <Arrow x={84} y={Y.body} filled={hasBody} />
          <Arrow x={100} y={Y.waist} filled={Boolean(waist)} />
          <Arrow x={80} y={Y.legs} filled={Boolean(legs)} />
          <Arrow x={84} y={Y.feet} filled={Boolean(feet)} />
        </g>
      </svg>

      <Label top={Y.head - 20} title="Glava" item={head} stat={head && stats.get(head.id)} empty={EMPTY_TEXT.head as string} />
      <Label top={Y.neck - 20} title="Vrat" item={neck} stat={neck && stats.get(neck.id)} empty={EMPTY_TEXT.neck as string} />

      <div className={styles.bodyHeading}>Tijelo · {body.length} {body.length === 1 ? 'sloj' : 'sloja'}</div>
      <div className={styles.bodyList}>
        {rows.map(({ layer, item }) => (
          <Link key={layer} to={item ? `/artikl/${item.id}` : '/ormar'} className={styles.bodyRow}>
            <span className={styles.zone}>{slotLabel[layer]}</span>
            {item ? (
              <>
                <span className={styles.itemName}>{item.name}</span>
                <span className={styles.itemStats}>{statsLine(stats.get(item.id))}</span>
              </>
            ) : (
              <span className={styles.itemEmpty}>{EMPTY_TEXT[layer]}</span>
            )}
          </Link>
        ))}
      </div>

      <Label top={Y.waist - 20} title="Struk" item={waist} stat={waist && stats.get(waist.id)} empty={EMPTY_TEXT.waist as string} />
      <Label top={Y.legs - 20} title="Hlače" item={legs} stat={legs && stats.get(legs.id)} empty={EMPTY_TEXT.legs as string} />
      <Label top={Y.feet - 20} title="Stopala" item={feet} stat={feet && stats.get(feet.id)} empty={EMPTY_TEXT.feet as string} />
    </div>
  );
}
