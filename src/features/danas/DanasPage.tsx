import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { DEFAULT_PROFILE, addDays, forgottenItems, itemFitsWeather, latestWearBefore, utilization, weatherNeeds, wearStreak } from '@/domain';
import { formatDays, formatDayLong } from '@/lib/format';
import { useProfile, useWardrobe, useWeather } from '@/queries';
import { LinkButton } from '@/ui/Button';
import { Icon } from '@/ui/Icon';
import { GarmentIcon } from '@/ui/GarmentIcon';
import { Page, PageHeader } from '@/ui/Page';
import { OutfitCard } from './OutfitCard';
import { WeatherCard } from './WeatherCard';
import styles from './danas.module.css';

/** Naslovnica: prognoza, bilježenje outfita, generator, statistika, jučerašnji outfit, zaboravljeni komad. */
export function DanasPage() {
  const { items, wears, stats, today } = useWardrobe();
  const profileQuery = useProfile();
  const profile = profileQuery.data ?? DEFAULT_PROFILE;
  const weather = useWeather(profileQuery.data);
  const needs = weather.data ? weatherNeeds(weather.data) : undefined;

  const streak = wearStreak(wears, today);
  const util = useMemo(() => utilization(items, stats), [items, stats]);
  const worn30Percent = util.total > 0 ? Math.round((util.worn30 / util.total) * 100) : 0;
  // Zaboravljeni komad prikazujemo samo ako odgovara današnjem vremenu (kad je prognoza poznata).
  const forgotten = useMemo(() => forgottenItems(items, stats, today, { needs })[0], [items, stats, today, needs]);
  // Današnji outfit (ako je zabilježen) i zadnji prije današnjeg ("Jučer si nosio/la").
  const todayWear = wears.filter((w) => w.wornOn === today).at(-1);
  const previousWear = latestWearBefore(wears, today);

  return (
    <Page>
      <PageHeader eyebrow={formatDayLong(today)} title="Što nosiš danas?" />

      <WeatherCard weather={weather.data} needs={needs} loading={weather.isLoading} failed={weather.isError} />

      <section className={styles.capture}>
        <div className="stack" style={{ '--gap': '6px' } as React.CSSProperties}>
          <h2 className="display" style={{ fontSize: 20, fontWeight: 600, lineHeight: 1.2 }}>Zabilježi današnji outfit</h2>
          <p style={{ fontSize: 14, color: '#dce8e3' }}>Slikaj se pa će se komadi prepoznati iz ormara, ili ih odaberi ručno.</p>
        </div>
        <LinkButton to="/outfit" variant="secondary" block icon="camera">
          Slikaj outfit
        </LinkButton>
        <Link to="/nosim" className={styles.captureLink}>
          Odaberi iz ormara
        </Link>
      </section>

      <Link to="/generator" className={styles.generatorCard}>
        <div className={styles.generatorTiles} aria-hidden="true">
          <span style={{ background: '#A9BCD3', color: '#22384F', transform: 'rotate(-8deg)' }}><GarmentIcon kind="shirt" size={20} /></span>
          <span style={{ background: '#7C97B5', color: '#1B2A3B' }}><GarmentIcon kind="jeans" size={20} /></span>
          <span style={{ background: '#2B2B2B', color: '#E8E6E0', transform: 'rotate(8deg)' }}><GarmentIcon kind="sneakers" size={20} /></span>
        </div>
        <div className="stack" style={{ '--gap': '2px', flex: 1 } as React.CSSProperties}>
          <span className="title-md">Ne znaš što obući?</span>
          <span className="muted" style={{ fontSize: 13 }}>Zavrti ormar i dobij outfit prema vremenu</span>
        </div>
        <Icon name="chevron" size={20} />
      </Link>

      <div className={styles.stats}>
        <div>
          <strong className="display">{streak}</strong>
          <span>dana zaredom</span>
        </div>
        <div>
          <strong className="display">{items.length}</strong>
          <span>komada u ormaru</span>
        </div>
        <div>
          <strong className="display">{worn30Percent}%</strong>
          <span>nošeno ovaj mjesec</span>
        </div>
      </div>

      {todayWear && <OutfitCard title="Danas nosiš" wear={todayWear} items={items} stats={stats} profile={profile} />}
      {previousWear ? (
        <OutfitCard
          title={previousWear.wornOn === addDays(today, -1) ? 'Jučer si nosio/la' : 'Zadnji outfit'}
          wear={previousWear}
          items={items}
          stats={stats}
          profile={profile}
        />
      ) : (
        !todayWear && (
          <section className="card stack" style={{ '--gap': '6px' } as React.CSSProperties}>
            <h2 className="title-md">Jučer si nosio/la</h2>
            <p className="muted">Još nema zabilježenih outfita. Zabilježi današnji pa će se ovdje prikazati na silueti.</p>
          </section>
        )
      )}

      {forgotten && (
        <Link to="/zaboravljeno" className={styles.forgotten}>
          <div className={styles.forgottenTile} style={{ background: forgotten.item.color.hex }}>
            <GarmentIcon kind={forgotten.item.kind} size={28} />
          </div>
          <div className="stack" style={{ '--gap': '3px', flex: 1 } as React.CSSProperties}>
            {needs && itemFitsWeather(forgotten.item, needs) && <span className={styles.forgottenTag}>Odgovara današnjem vremenu</span>}
            <span style={{ fontSize: 14, fontWeight: 600 }}>
              {forgotten.item.name} · nije nošeno {formatDays(forgotten.idleDays)}
            </span>
            <span style={{ fontSize: 12 }}>Pogledaj što s njim</span>
          </div>
          <Icon name="chevron" size={20} />
        </Link>
      )}
    </Page>
  );
}
