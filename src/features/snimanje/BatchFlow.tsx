import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { addedOnDay, initialKind, lastAddedKind, recentBrands, suggestedKinds, type Item } from '@/domain';
import { useItems, useSaveItem, useToday } from '@/queries';
import { Icon } from '@/ui/Icon';
import { draftToNewItem, suggestName, type ItemDraft } from '../shared/itemDraft';
import { BatchDone } from './BatchDone';
import { BatchReview } from './BatchReview';
import { DetailsWizard } from './DetailsWizard';
import { ProcessingView } from './ProcessingView';
import { TopBar } from './TopBar';
import type { BatchEntry } from './batch';
import type { BatchController } from './useBatch';
import styles from './batch.module.css';

interface BatchFlowProps {
  controller: BatchController;
  /** Komad je spremljen (za traku "Zadnje spremljeno" na kameri). */
  onSaved: (item: Item) => void;
}

/**
 * Skupni unos unutar ekrana /dodaj: pregled odabranih slika → obrada svih odjednom → unos podataka
 * slika po sliku s pokazateljem koliko ih je ostalo → sažetak. Stanje je u useBatch (pravila u batch.ts),
 * a podatke o komadu upisuje isti čarobnjak kao pri slikanju jednog komada.
 */
export function BatchFlow({ controller, onSaved }: BatchFlowProps) {
  const navigate = useNavigate();
  const items = useItems();
  const today = useToday();
  const save = useSaveItem();
  const [error, setError] = useState<string | null>(null);
  const { stage, entries, progress, current, download } = controller;

  const itemList = useMemo(() => items.data ?? [], [items.data]);
  const brands = useMemo(() => recentBrands(itemList), [itemList]);
  /** Slike koje korisnik još nije riješio (uključujući trenutnu). */
  const left = progress.total - progress.handled;

  /** Prekid dok ima neriješenih slika traži potvrdu: obrađene slike se ne pamte. */
  function confirmStop(): boolean {
    return stage !== 'working' || window.confirm(`Prekinuti skupni unos? Slike koje još nisu spremljene neće biti dodane (preostalo: ${left}).`);
  }

  function stop() {
    if (!confirmStop()) return;
    setError(null);
    controller.reset();
  }

  function leave() {
    if (confirmStop()) navigate('/ormar');
  }

  async function saveEntry(entry: BatchEntry, draft: ItemDraft) {
    if (!entry.result) return;
    setError(null);
    try {
      const saved = await save.mutateAsync({ values: draftToNewItem(draft, suggestName(draft)), photo: entry.result.blob });
      onSaved(saved);
      controller.finish(entry.id, 'saved');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Spremanje nije uspjelo.');
    }
  }

  function skip(entry: BatchEntry) {
    setError(null);
    controller.finish(entry.id, 'skipped');
  }

  /** Trenutna slika: čarobnjak kad je obrađena, obavijest ako nije uspjelo, inače čekanje na obradu. */
  function renderCurrent(entry: BatchEntry) {
    const { result } = entry;
    if (entry.status === 'ready' && result) {
      return (
        <DetailsWizard
          key={entry.id}
          photoUrl={result.url}
          backgroundRemoved={result.backgroundRemoved}
          color={result.color}
          initialKind={initialKind(result.guesses, lastAddedKind(itemList) ?? 'tshirt')}
          suggestedKinds={suggestedKinds(result.guesses)}
          recentBrands={brands}
          saving={save.isPending}
          error={error}
          onSave={(draft) => void saveEntry(entry, draft)}
          onPhotoEdited={(photo) => controller.editPhoto(entry.id, photo)}
          batch={{ remaining: progress.remaining, onSkip: () => skip(entry) }}
        />
      );
    }
    if (entry.status === 'failed') {
      return (
        <div className={styles.notice} role="alert">
          <span className={styles.noticeIcon}>
            <Icon name="image" size={32} />
          </span>
          <h2 className={styles.noticeTitle}>Slika se nije mogla obraditi</h2>
          <p className={styles.noticeText}>Moguće je da format slike nije podržan. Slika se može preskočiti, ostale se nastavljaju obrađivati.</p>
          <div className={styles.noticeActions}>
            <button type="button" className={styles.cta} onClick={() => skip(entry)}>
              Preskoči sliku
            </button>
          </div>
        </div>
      );
    }
    return (
      <ProcessingView
        previewUrl={entry.thumbUrl}
        progress={download}
        title="Obrada slike…"
        detail={`Slika ${progress.position} od ${progress.total}. Unos podataka otvara se čim obrada završi.`}
        onSkip={() => skip(entry)}
      />
    );
  }

  const closeLabel = stage === 'review' ? 'Odustani' : stage === 'working' ? 'Prekini skupni unos' : 'Natrag na kameru';

  return (
    <>
      <TopBar
        count={addedOnDay(itemList, today)}
        closeLabel={closeLabel}
        onClose={stop}
        batch={stage === 'working' ? progress : undefined}
        onDone={stage === 'working' ? leave : undefined}
      />
      {stage === 'review' && <BatchReview entries={entries} onAdd={controller.add} onRemove={controller.remove} onStart={controller.start} />}
      {stage === 'working' && current && renderCurrent(current)}
      {stage === 'done' && <BatchDone progress={progress} onAddMore={controller.reset} />}
    </>
  );
}
