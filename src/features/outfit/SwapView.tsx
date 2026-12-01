import { useMemo, useState } from 'react';
import { itemSlot, type Id, type Item, type ItemStats } from '@/domain';
import { colorLabel, kindLabel, partLabel, slotLabel } from '@/i18n/hr';
import { Button, LinkButton } from '@/ui/Button';
import { Chip } from '@/ui/Chip';
import { Icon } from '@/ui/Icon';
import { Page, PageHeader } from '@/ui/Page';
import { ItemThumb } from '../shared/ItemThumb';
import type { OutfitEntry } from './outfit';
import styles from './outfit.module.css';

interface SwapViewProps {
  /** Redak koji se mijenja; null = dodavanje komada koji model nije prepoznao. */
  entry: OutfitEntry | null;
  items: readonly Item[];
  stats: ReadonlyMap<Id, ItemStats>;
  onPick: (itemId: Id) => void;
  onRemove: () => void;
  onBack: () => void;
}

/** Ekran "Zamijeni komad": najsličniji komadi za dio sa slike, pretraga i cijeli ormar. */
export function SwapView({ entry, items, stats, onPick, onRemove, onBack }: SwapViewProps) {
  const similar = useMemo(() => (entry ? entry.candidates.map((candidate) => candidate.item) : []), [entry]);
  const [scope, setScope] = useState<'similar' | 'all'>(similar.length > 0 ? 'similar' : 'all');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<Id | null>(entry?.chosenId ?? null);

  const list = useMemo(() => {
    const source = scope === 'similar' ? similar : [...items].sort((a, b) => a.name.localeCompare(b.name, 'hr'));
    const text = query.trim().toLowerCase();
    if (!text) return source;
    return source.filter((item) => [item.name, item.brand ?? '', colorLabel[item.color.name], kindLabel[item.kind]].join(' ').toLowerCase().includes(text));
  }, [scope, similar, items, query]);

  const selected = items.find((item) => item.id === selectedId);
  const current = entry?.predictedId ? items.find((item) => item.id === entry.predictedId) : undefined;
  const wears = (item: Item) => stats.get(item.id)?.wearCount ?? 0;

  return (
    <Page withTabBar={false}>
      <PageHeader title={entry ? 'Zamijeni komad' : 'Dodaj komad'} onBack={onBack} size="lg" />

      {entry && (
        <div className={styles.current}>
          <div className={styles.currentCrop}>{entry.cropUrl ? <img src={entry.cropUrl} alt="Isječak sa slike" /> : <span className="muted" style={{ fontSize: 11 }}>isječak slike</span>}</div>
          <div className="stack" style={{ '--gap': '2px' } as React.CSSProperties}>
            <span className="muted" style={{ fontSize: 12 }}>
              {entry.part ? `Prepoznato kao: ${partLabel[entry.part]}` : 'Ručno dodano'}
            </span>
            {current && <span style={{ fontSize: 16, fontWeight: 600 }}>{current.name}</span>}
            <span className="muted" style={{ fontSize: 13 }}>
              Nije točno? Odaberi pravi komad.
            </span>
          </div>
        </div>
      )}

      <div className="stack" style={{ '--gap': '10px' } as React.CSSProperties}>
        <div className={styles.search}>
          <Icon name="search" size={20} />
          <input type="search" aria-label="Traži u ormaru" placeholder="Traži po imenu, boji, brendu" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <div className={styles.chips} role="group" aria-label="Što se prikazuje">
          {similar.length > 0 && (
            <Chip selected={scope === 'similar'} onClick={() => setScope('similar')}>
              {entry?.part ? partLabel[entry.part] : 'Slični'}
            </Chip>
          )}
          <Chip selected={scope === 'all'} onClick={() => setScope('all')}>
            Cijeli ormar
          </Chip>
        </div>
      </div>

      <div className="stack" style={{ '--gap': '8px' } as React.CSSProperties}>
        <span className={styles.listTitle}>{scope === 'similar' ? 'Najsličnije iz tvog ormara' : 'Tvoj ormar'}</span>
        {list.length === 0 && <p className="muted">Nema komada koji odgovaraju pretrazi.</p>}
        <div className={styles.options}>
          {list.map((item, index) => (
            <button key={item.id} type="button" className={styles.option} aria-pressed={selectedId === item.id} onClick={() => setSelectedId(item.id)}>
              <ItemThumb item={item} size={44} />
              <span className={styles.rowText}>
                <span className={styles.rowName} style={{ fontSize: 14 }}>
                  {item.name}
                </span>
                <span className={styles.optionMeta}>
                  {scope === 'similar' && index === 0 && !query ? 'Najsličnije · ' : ''}
                  {scope === 'all' ? `${slotLabel[itemSlot(item)]} · ` : ''}
                  {wears(item)}× nošeno
                </span>
              </span>
              <span className={styles.radio} aria-hidden="true" />
            </button>
          ))}
        </div>
      </div>

      <div className={styles.missing}>
        <div>
          <span style={{ fontSize: 14, fontWeight: 600 }}>Nema ga u ormaru?</span>
          <span className="muted" style={{ fontSize: 12, lineHeight: 1.35 }}>
            Može se dodati i bez slike, sliku je moguće dodati kasnije.
          </span>
        </div>
        <LinkButton to="/artikl/novi" variant="secondary" icon="plus">
          Novi artikl
        </LinkButton>
      </div>

      {entry && (
        <button type="button" className={styles.danger} onClick={onRemove}>
          <Icon name="trash" size={18} />
          Ukloni iz outfita
        </button>
      )}

      <div className={styles.bar}>
        <Button block disabled={!selected} onClick={() => selected && onPick(selected.id)}>
          {selected ? `${entry ? 'Zamijeni s' : 'Dodaj'}: ${selected.name}` : 'Odaberi komad'}
        </Button>
      </div>
    </Page>
  );
}
