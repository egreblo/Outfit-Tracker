import { useMemo } from 'react';
import { SUGGESTION_COUNT, itemSlot, type Id, type Item, type ItemStats } from '@/domain';
import { partLabel, partQuestion, slotLabel } from '@/i18n/hr';
import { formatRecognized } from '@/lib/format';
import { Button, LinkButton } from '@/ui/Button';
import { Pill } from '@/ui/Chip';
import { Icon } from '@/ui/Icon';
import { Page, PageHeader } from '@/ui/Page';
import { ItemThumb } from '../shared/ItemThumb';
import { finalItemIds, visibleEntries, type OutfitEntry, type RecognitionScore } from './outfit';
import styles from './outfit.module.css';

interface ConfirmViewProps {
  photoUrl: string;
  entries: OutfitEntry[];
  items: readonly Item[];
  stats: ReadonlyMap<Id, ItemStats>;
  /** Sprema li se slika uz outfit (postavka u profilu). */
  keepPhoto: boolean;
  /** Dosadašnja točnost prepoznavanja na ovom uređaju. */
  score: RecognitionScore | null;
  saving: boolean;
  error: string | null;
  onChoose: (key: string, itemId: Id) => void;
  onSwap: (key: string) => void;
  onRemove: (key: string) => void;
  onAdd: () => void;
  onRetake: () => void;
  onConfirm: () => void;
}

/** Ekran "Je li ovo točno?": prepoznati komadi s mogućnošću zamjene prije spremanja outfita. */
export function ConfirmView({ photoUrl, entries, items, stats, keepPhoto, score, saving, error, onChoose, onSwap, onRemove, onAdd, onRetake, onConfirm }: ConfirmViewProps) {
  const itemsById = useMemo(() => new Map(items.map((item) => [item.id, item])), [items]);
  const shown = visibleEntries(entries);
  const detected = shown.filter((entry) => entry.part !== null);
  const unsure = detected.filter((entry) => !entry.sure).length;
  const count = finalItemIds(entries).length;

  const note =
    detected.length === 0
      ? 'Pokušaj s boljom slikom ili dodaj komade iz ormara.'
      : `Sigurno: ${detected.length - unsure}, za provjeru: ${unsure}. Pogrešno prepoznat komad možeš zamijeniti.`;
  const retention = keepPhoto ? 'Slika se sprema uz outfit (isključuje se u profilu).' : 'Slika se briše čim potvrdiš.';

  return (
    <Page withTabBar={false}>
      <PageHeader title="Je li ovo točno?" backTo="/" size="lg" />

      <div className={styles.summary}>
        <div className={styles.photo}>
          <img src={photoUrl} alt="Tvoja slika" />
        </div>
        <div className={styles.summaryText}>
          <div className={styles.summaryTitle}>{detected.length > 0 ? formatRecognized(detected.length) : 'Odjeća nije prepoznata'}</div>
          <div className={styles.summaryNote}>
            {note} {retention}
          </div>
          {score && score.total > 0 && (
            <div className={styles.score}>
              Dosad točno: {score.top1} od {score.total} ({Math.round((score.top1 / score.total) * 100)} %), među prva tri: {score.top3}
            </div>
          )}
          <button type="button" className={styles.textButton} style={{ justifyContent: 'flex-start', minHeight: 32 }} onClick={onRetake}>
            <Icon name="camera" size={16} />
            Slikaj ponovno
          </button>
        </div>
      </div>

      <div className={styles.rows}>
        {shown.map((entry) => {
          const chosen = entry.chosenId ? itemsById.get(entry.chosenId) : undefined;

          if (entry.part && entry.candidates.length === 0) {
            return (
              <div key={entry.key} className={styles.ask}>
                <div className={styles.askHead}>
                  <span className={styles.askTitle}>{partLabel[entry.part]} prepoznat, a u ormaru ga nema</span>
                  {entry.cropUrl && (
                    <span className={styles.crop}>
                      <img src={entry.cropUrl} alt="" />
                    </span>
                  )}
                </div>
                <LinkButton to="/artikl/novi" variant="secondary" icon="plus" block>
                  Dodaj komad
                </LinkButton>
                <button type="button" className={styles.outlineButton} onClick={() => onSwap(entry.key)}>
                  <Icon name="swap" size={16} />
                  Odaberi iz ormara
                </button>
                <button type="button" className={styles.danger} onClick={() => onRemove(entry.key)}>
                  Ukloni iz outfita
                </button>
              </div>
            );
          }

          if (entry.part && !entry.sure) {
            return (
              <div key={entry.key} className={styles.ask}>
                <div className={styles.askHead}>
                  <span className={styles.askTitle}>{partQuestion[entry.part]}</span>
                  <Pill tone="warn">Provjeri</Pill>
                </div>
                {entry.cropUrl && (
                  <div className="row" style={{ '--gap': '10px' } as React.CSSProperties}>
                    <span className={styles.crop}>
                      <img src={entry.cropUrl} alt="Isječak sa slike" />
                    </span>
                    <span className="muted" style={{ fontSize: 13 }}>
                      Dio sa slike. Odaberi komad koji mu najviše odgovara.
                    </span>
                  </div>
                )}
                <div className={styles.candidates} role="group" aria-label={partQuestion[entry.part]}>
                  {entry.candidates.slice(0, SUGGESTION_COUNT).map(({ item }) => (
                    <button key={item.id} type="button" className={styles.candidate} aria-pressed={entry.chosenId === item.id} onClick={() => onChoose(entry.key, item.id)}>
                      <ItemThumb item={item} size={56} />
                      <span className={styles.candidateName}>{item.name}</span>
                    </button>
                  ))}
                </div>
                <button type="button" className={styles.outlineButton} onClick={() => onSwap(entry.key)}>
                  <Icon name="swap" size={16} />
                  Nije nijedna od ovih? Odaberi iz ormara
                </button>
              </div>
            );
          }

          if (!chosen) return null;
          return (
            <div key={entry.key} className={styles.row}>
              <div className={styles.thumbWrap}>
                <ItemThumb item={chosen} />
                <span className={styles.check}>
                  <Icon name="check" size={11} strokeWidth={3.2} label="Sigurno" />
                </span>
              </div>
              <div className={styles.rowText}>
                <span className={styles.rowName}>{chosen.name}</span>
                <span className={styles.rowMeta}>
                  {slotLabel[itemSlot(chosen)]} · {stats.get(chosen.id)?.wearCount ?? 0}×
                </span>
              </div>
              <button type="button" className={styles.swap} onClick={() => onSwap(entry.key)}>
                <Icon name="swap" size={16} />
                Zamijeni
              </button>
            </div>
          );
        })}
      </div>

      <div className={styles.bar}>
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
        <Button block disabled={count === 0 || saving} onClick={onConfirm}>
          {saving ? 'Spremam…' : `Potvrdi outfit · ${count} ${count === 1 ? 'komad' : 'komada'}`}
        </Button>
        <button type="button" className={styles.textButton} onClick={onAdd}>
          <Icon name="plus" size={16} />
          Dodaj komad iz ormara
        </button>
      </div>
    </Page>
  );
}
