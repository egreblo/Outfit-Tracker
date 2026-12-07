import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { addedOnDay, lastAddedKind, recentBrands, type ColorSample, type Item } from '@/domain';
import { useItems, useSaveItem, useServices, useToday } from '@/queries';
import { useThemeColor } from '@/lib/useThemeColor';
import { draftToNewItem, suggestName, type ItemDraft } from '../shared/itemDraft';
import { BatchFlow } from './BatchFlow';
import { CameraView } from './CameraView';
import { DetailsWizard } from './DetailsWizard';
import { ProcessingView } from './ProcessingView';
import { TopBar } from './TopBar';
import { useBatch } from './useBatch';
import styles from './snimanje.module.css';

/** Obrađena slika komada, spremna za čarobnjak. */
interface Shot {
  /** Stalan broj snimke: čarobnjak se po njemu ponovno stvara za novu snimku, ali ne i kad se slika samo uredi. */
  id: number;
  blob: Blob;
  url: string;
  color: ColorSample;
  backgroundRemoved: boolean;
}

/** Slika dok se još obrađuje (prikazuje se zatamnjeno). */
interface Captured {
  url: string;
}

/** Boja sustavske trake na ovom tamnom ekranu (kao --s-bg u snimanje.module.css). */
const SCREEN_THEME_COLOR = '#141A17';

/**
 * Ruta /dodaj: brzo dodavanje komada jednog za drugim.
 *
 * Tri faze, izvedene iz stanja (nema posebnog "stroja stanja"):
 *   kamera → (captured) obrada → (shot) čarobnjak → spremanje → opet kamera.
 *
 * Kad se iz galerije odabere više slika odjednom, preuzima ih skupni unos (BatchFlow), koji ima
 * vlastiti tijek: pregled → obrada svih → unos podataka slika po sliku → sažetak.
 */
export function SnimanjePage() {
  const navigate = useNavigate();
  const { vision } = useServices();
  const items = useItems();
  const today = useToday();
  const save = useSaveItem();
  const batch = useBatch();
  useThemeColor(SCREEN_THEME_COLOR);

  const [captured, setCaptured] = useState<Captured | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [shot, setShot] = useState<Shot | null>(null);
  const [lastSaved, setLastSaved] = useState<Item | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** Redni broj zadnje obrade: rezultat starije (otkazane) obrade se zanemaruje. */
  const job = useRef(0);
  /** Broj zadnje snimke (vidi Shot.id). */
  const shotCount = useRef(0);

  // Privremene adrese slika oslobađaju se čim se zamijene ili ekran nestane.
  useEffect(() => () => {
    if (captured) URL.revokeObjectURL(captured.url);
  }, [captured]);
  useEffect(() => () => {
    if (shot) URL.revokeObjectURL(shot.url);
  }, [shot]);

  const itemList = useMemo(() => items.data ?? [], [items.data]);
  const brands = useMemo(() => recentBrands(itemList), [itemList]);
  const count = addedOnDay(itemList, today);
  const phase = shot ? 'details' : captured ? 'processing' : 'camera';

  async function handlePhoto(photo: Blob) {
    const mine = ++job.current;
    setError(null);
    setProgress(null);
    setCaptured({ url: URL.createObjectURL(photo) });
    try {
      const cutout = await vision.removeBackground(photo, (percent) => {
        if (job.current === mine) setProgress(percent);
      });
      const color = await vision.dominantColor(cutout);
      if (job.current !== mine) return;
      setShot({ id: ++shotCount.current, blob: cutout, url: URL.createObjectURL(cutout), color, backgroundRemoved: cutout !== photo });
      setCaptured(null);
    } catch (e) {
      if (job.current !== mine) return;
      setError(e instanceof Error ? e.message : 'Slika se nije mogla obraditi. Pokušaj ponovno.');
      setCaptured(null);
    }
  }

  /**
   * Korisnik je ručno uredio sliku (obrisao ostatke pozadine): nova slika zamjenjuje staru, a boja se prepoznaje
   * iznova. Vraća novu boju da čarobnjak može ažurirati nacrt ako je korisnik nije sam birao.
   */
  async function handlePhotoEdited(edited: Blob): Promise<ColorSample> {
    const color = await vision.dominantColor(edited);
    const url = URL.createObjectURL(edited);
    // Stara adresa se oslobađa u efektu iznad čim se `shot` promijeni.
    setShot((current) => (current ? { ...current, blob: edited, url, color, backgroundRemoved: true } : current));
    return color;
  }

  /** Jedna slika ide običnim tijekom, više njih skupnim unosom. */
  function handleGallery(files: File[]) {
    const [only] = files;
    if (files.length === 1 && only) void handlePhoto(only);
    else batch.add(files);
  }

  /** Odustani od obrade ili odbaci snimku i vrati se na kameru. */
  function backToCamera() {
    job.current += 1;
    setCaptured(null);
    setShot(null);
    setError(null);
  }

  async function handleSave(draft: ItemDraft, after: 'next' | 'edit') {
    if (!shot) return;
    setError(null);
    try {
      const saved = await save.mutateAsync({ values: draftToNewItem(draft, suggestName(draft)), photo: shot.blob });
      setLastSaved(saved);
      if (after === 'edit') navigate(`/artikl/${saved.id}`);
      else setShot(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Spremanje nije uspjelo.');
    }
  }

  const closeLabel = phase === 'camera' ? 'Zatvori' : phase === 'processing' ? 'Odustani' : 'Natrag na kameru';

  return (
    <div className={styles.screen}>
      {batch.stage !== 'none' ? (
        <BatchFlow controller={batch} onSaved={setLastSaved} />
      ) : (
        <>
          <TopBar count={count} closeLabel={closeLabel} onClose={phase === 'camera' ? () => navigate('/') : backToCamera} />
          {phase === 'camera' && (
            <CameraView lastSaved={lastSaved} error={error} onPhoto={(photo) => void handlePhoto(photo)} onGallery={handleGallery} />
          )}
          {phase === 'processing' && captured && <ProcessingView previewUrl={captured.url} progress={progress} />}
          {phase === 'details' && shot && (
            <DetailsWizard
              key={shot.id}
              photoUrl={shot.url}
              backgroundRemoved={shot.backgroundRemoved}
              color={shot.color}
              initialKind={lastSaved?.kind ?? lastAddedKind(itemList) ?? 'tshirt'}
              recentBrands={brands}
              saving={save.isPending}
              error={error}
              onSave={(draft, after) => void handleSave(draft, after)}
              onPhotoEdited={handlePhotoEdited}
              onRetake={backToCamera}
            />
          )}
        </>
      )}
    </div>
  );
}
