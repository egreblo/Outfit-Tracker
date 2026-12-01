import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SLOT_ORDER, itemSlot, type Id, type SlotId } from '@/domain';
import { slotLabel } from '@/i18n/hr';
import { useLogWear, useWardrobe } from '@/queries';
import { Button } from '@/ui/Button';
import { Page, PageHeader, Spinner } from '@/ui/Page';
import { ItemCard } from '../shared/ItemCard';
import styles from './NosimPage.module.css';

/**
 * Ručni odabir današnjeg outfita iz ormara (bez slike).
 * Po jedan komad po "slotu" (jakna, gornji dio, hlače…); klik na odabrani ga poništava.
 */
export function NosimPage() {
  const { items, stats, today, isLoading } = useWardrobe();
  const logWear = useLogWear();
  const navigate = useNavigate();
  const [chosen, setChosen] = useState<Partial<Record<SlotId, Id>>>({});

  const bySlot = useMemo(() => {
    const groups = new Map<SlotId, typeof items>();
    for (const item of items) {
      const slot = itemSlot(item);
      groups.set(slot, [...(groups.get(slot) ?? []), item]);
    }
    return groups;
  }, [items]);

  const itemIds = Object.values(chosen);

  async function save() {
    await logWear.mutateAsync({ wornOn: today, itemIds, source: 'manual', photoKey: null });
    navigate('/');
  }

  return (
    <Page withTabBar={false}>
      <PageHeader title="Što nosiš danas?" backTo="/" size="lg" />
      <p className="muted">Odaberi komade iz ormara. Po jedan za svaki dio odjeće.</p>
      {isLoading && <Spinner />}

      {SLOT_ORDER.filter((slot) => bySlot.has(slot)).map((slot) => (
        <section key={slot} className="stack" style={{ '--gap': '8px' } as React.CSSProperties}>
          <h2 className="label">{slotLabel[slot]}</h2>
          <div className={styles.row}>
            {(bySlot.get(slot) ?? []).map((item) => {
              const selected = chosen[slot] === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={selected}
                  className={styles.option}
                  onClick={() => setChosen((c) => ({ ...c, [slot]: selected ? undefined : item.id }))}
                >
                  <ItemCard item={item} stat={stats.get(item.id)} height={72} />
                </button>
              );
            })}
          </div>
        </section>
      ))}

      <div className={styles.saveBar}>
        <Button block disabled={itemIds.length === 0 || logWear.isPending} onClick={() => void save()}>
          {itemIds.length === 0 ? 'Odaberi barem jedan komad' : `Spremi outfit · ${itemIds.length} ${itemIds.length === 1 ? 'komad' : 'komada'}`}
        </Button>
      </div>
    </Page>
  );
}
