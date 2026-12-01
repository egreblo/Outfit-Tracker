import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { itemFitsWeather, weatherNeeds, type Item } from '@/domain';
import { colorLabel, kindLabel } from '@/i18n/hr';
import { useProfile, useWardrobe, useWeather } from '@/queries';
import { Chip } from '@/ui/Chip';
import { Icon } from '@/ui/Icon';
import { EmptyState, ErrorNotice, Page, PageHeader, Spinner } from '@/ui/Page';
import { ItemCard } from '../shared/ItemCard';
import styles from './OrmarPage.module.css';

type FilterId = 'all' | 'weather' | 'tops' | 'bottoms' | 'shoes' | 'outer' | 'accessories';

/** Filteri po vrsti (jednostavni predikati — dodaj novi unos za novi filter). */
const GROUP_FILTERS: Array<{ id: Exclude<FilterId, 'all' | 'weather'>; label: string; test: (item: Item) => boolean }> = [
  { id: 'tops', label: 'Gornji dio', test: (i) => i.zone === 'body' && i.layer !== 'outer' },
  { id: 'bottoms', label: 'Donji dio', test: (i) => i.zone === 'legs' },
  { id: 'shoes', label: 'Obuća', test: (i) => i.zone === 'feet' },
  { id: 'outer', label: 'Jakne', test: (i) => i.layer === 'outer' },
  { id: 'accessories', label: 'Dodaci', test: (i) => i.zone === 'head' || i.zone === 'neck' || i.zone === 'waist' },
];

export function OrmarPage() {
  const { items, stats, isLoading, error } = useWardrobe();
  const profile = useProfile();
  const weather = useWeather(profile.data);
  const needs = weather.data ? weatherNeeds(weather.data) : null;

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterId>('all');

  const visible = useMemo(() => {
    const text = query.trim().toLowerCase();
    return items.filter((item) => {
      if (filter === 'weather' && needs && !itemFitsWeather(item, needs)) return false;
      const group = GROUP_FILTERS.find((f) => f.id === filter);
      if (group && !group.test(item)) return false;
      if (!text) return true;
      const haystack = [item.name, item.brand ?? '', colorLabel[item.color.name], kindLabel[item.kind]].join(' ').toLowerCase();
      return haystack.includes(text);
    });
  }, [items, query, filter, needs]);

  return (
    <Page>
      <PageHeader
        title="Ormar"
        action={
          <div className="row">
            <span className="muted">{items.length} komada</span>
            <Link to="/artikl/novi" aria-label="Dodaj novi artikl" className={styles.add}>
              <Icon name="plus" size={22} strokeWidth={2.4} />
            </Link>
          </div>
        }
      />

      <div className={styles.search}>
        <Icon name="search" size={20} />
        <input type="search" aria-label="Traži u ormaru" placeholder="Traži po boji, vrsti, brendu" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>

      <div className={styles.filters} role="group" aria-label="Filteri">
        <Chip selected={filter === 'all'} onClick={() => setFilter('all')}>
          Sve
        </Chip>
        {needs && (
          <Chip tone="info" selected={filter === 'weather'} icon="cloud-rain" onClick={() => setFilter('weather')}>
            Za današnje vrijeme
          </Chip>
        )}
        {GROUP_FILTERS.map((f) => (
          <Chip key={f.id} selected={filter === f.id} onClick={() => setFilter(f.id)}>
            {f.label}
          </Chip>
        ))}
      </div>

      {error ? (
        <ErrorNotice error={error} />
      ) : isLoading ? (
        <Spinner />
      ) : items.length === 0 ? (
        <EmptyState title="Ormar je prazan" text="Dodaj prvi komad: slikaj ga ili ga upiši bez slike." actionLabel="Dodaj komad" actionTo="/artikl/novi" />
      ) : visible.length === 0 ? (
        <EmptyState title="Nema rezultata" text="Promijeni pretragu ili filter." />
      ) : (
        <div className={styles.grid}>
          {visible.map((item) => (
            <ItemCard key={item.id} item={item} stat={stats.get(item.id)} to={`/artikl/${item.id}`} />
          ))}
        </div>
      )}
    </Page>
  );
}
