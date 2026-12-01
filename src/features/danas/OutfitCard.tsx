import { useState } from 'react';
import type { Id, Item, ItemStats, Profile, Wear } from '@/domain';
import { formatDayLong } from '@/lib/format';
import { useImageUrl } from '@/queries';
import { Icon } from '@/ui/Icon';
import { Sheet } from '@/ui/Sheet';
import { OutfitDiagram } from './OutfitDiagram';
import styles from './danas.module.css';

interface OutfitCardProps {
  title: string;
  wear: Wear;
  items: Item[];
  stats: ReadonlyMap<Id, ItemStats>;
  profile: Profile;
}

/** Kartica jednog outfita: silueta u odjeći + ploča sa slikom (ako je sačuvana). */
export function OutfitCard({ title, wear, items, stats, profile }: OutfitCardProps) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const photo = useImageUrl(wear.photoKey);
  const worn = wear.itemIds.map((id) => items.find((i) => i.id === id)).filter((i): i is Item => Boolean(i));

  return (
    <section className="card stack" style={{ '--gap': '12px', padding: 16 } as React.CSSProperties}>
      <div className={styles.cardHeader}>
        <div className="stack" style={{ '--gap': '2px' } as React.CSSProperties}>
          <h2 className="title-md">{title}</h2>
          <span className="muted" style={{ fontSize: 12 }}>{formatDayLong(wear.wornOn).toLowerCase()}</span>
        </div>
        <button type="button" className={styles.photoButton} onClick={() => setSheetOpen(true)}>
          <Icon name="image" size={18} />
          Pogledaj sliku
        </button>
      </div>

      <OutfitDiagram gender={profile.gender} legTorsoRatio={profile.legTorsoRatio} items={worn} stats={stats} />

      <Sheet open={sheetOpen} onClose={() => setSheetOpen(false)} title={title} subtitle="Povuci prema dolje za zatvaranje">
        <div className={styles.photoPlaceholder}>
          {photo.data ? <img src={photo.data} alt="Slika outfita" /> : <span className="muted">Za ovaj dan nema sačuvane slike.</span>}
          <div className={styles.photoChips}>
            {worn.map((item) => (
              <span key={item.id}>{item.name}</span>
            ))}
          </div>
        </div>
      </Sheet>
    </section>
  );
}
