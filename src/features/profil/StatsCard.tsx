import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { averageCostPerWear, mostWorn, utilization, wearStreak, type DayString, type Id, type Item, type ItemStats, type Wear } from '@/domain';
import { formatMoney } from '@/lib/format';
import { Icon } from '@/ui/Icon';
import styles from './profil.module.css';

interface StatsCardProps {
  items: Item[];
  wears: Wear[];
  stats: ReadonlyMap<Id, ItemStats>;
  today: DayString;
}

/** "Tvoj ormar u brojkama": sve se računa u domeni (src/domain/stats.ts), ovdje se samo prikazuje. */
export function StatsCard({ items, wears, stats, today }: StatsCardProps) {
  const util = useMemo(() => utilization(items, stats), [items, stats]);
  const top = useMemo(() => mostWorn(items, stats, 3), [items, stats]);
  const streak = wearStreak(wears, today);
  const avgCost = averageCostPerWear(stats);
  const percent = util.total > 0 ? Math.round((util.worn30 / util.total) * 100) : 0;
  const maxWear = top[0]?.wearCount ?? 1;

  return (
    <section className="card stack">
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
        <h2 className="title-md">Tvoj ormar u brojkama</h2>
        <span className="muted" style={{ fontSize: 12 }}>zadnjih 30 dana</span>
      </div>

      <div className={styles.kpis}>
        <div>
          <strong className="display">{util.total}</strong>
          <span>komada u ormaru</span>
        </div>
        <div>
          <strong className="display">{percent}%</strong>
          <span>nošeno ({util.worn30} od {util.total} komada)</span>
        </div>
        <div>
          <strong className="display">{streak}</strong>
          <span>dana zaredom</span>
        </div>
        <div>
          <strong className="display">{formatMoney(avgCost)}</strong>
          <span>prosječno po nošenju</span>
        </div>
      </div>

      <div className="stack" style={{ '--gap': '8px' } as React.CSSProperties}>
        <span style={{ fontSize: 13, fontWeight: 600 }}>Iskorištenost ormara</span>
        <div
          className={styles.bar}
          role="img"
          aria-label={`Od ${util.total} komada: ${util.worn30} nošeno u zadnjih 30 dana, ${util.worn90} nošeno prije 30 do 90 dana, ${util.idle90} nenošeno 90 i više dana`}
        >
          <div style={{ flex: util.worn30, background: 'var(--brand)' }} />
          <div style={{ flex: util.worn90, background: '#a9c7bb' }} />
          <div style={{ flex: util.idle90, background: '#e7b9a8' }} />
        </div>
        <ul className={styles.legend}>
          <li><i style={{ background: 'var(--brand)' }} /> <span>Nošeno u zadnjih 30 dana</span> <b>{util.worn30}</b></li>
          <li><i style={{ background: '#a9c7bb' }} /> <span>Nošeno prije 30 do 90 dana</span> <b>{util.worn90}</b></li>
          <li>
            <Link to="/zaboravljeno">
              <i style={{ background: '#e7b9a8' }} /> <span>Nenošeno 90 i više dana</span> <b>{util.idle90}</b> <Icon name="chevron" size={16} />
            </Link>
          </li>
        </ul>
      </div>

      {top.length > 0 && (
        <div className="stack" style={{ '--gap': '10px' } as React.CSSProperties}>
          <span style={{ fontSize: 13, fontWeight: 600 }}>Najčešće nošeno</span>
          {top.map(({ item, wearCount }) => (
            <div key={item.id} className="stack" style={{ '--gap': '6px' } as React.CSSProperties}>
              <div className="row" style={{ justifyContent: 'space-between', fontSize: 13 }}>
                <span style={{ fontWeight: 500 }}>{item.name}</span>
                <span className="muted">{wearCount}×</span>
              </div>
              <div className={styles.meter}>
                <div style={{ width: `${(wearCount / maxWear) * 100}%` }} />
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
