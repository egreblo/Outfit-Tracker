import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DEFAULT_PROFILE, suggestOutfit, type GarmentPart, type Id } from '@/domain';
import { useLogWear, useProfile, useServices, useWardrobe } from '@/queries';
import { CaptureView } from './CaptureView';
import { ConfirmView } from './ConfirmView';
import { ProcessingView } from './ProcessingView';
import { SwapView } from './SwapView';
import { addManual, buildEntries, chooseItem, finalItemIds, removeEntry, scoreEntries, type OutfitEntry } from './outfit';
import { appendScore, overallScore } from './recognitionLog';

/** Slika koja je analizirana (smanjena) i adrese za prikaz; mijenja se samo kad se slika ponovno snimi. */
interface Shot {
  photo: Blob;
  photoUrl: string;
  cropUrls: string[];
}

/**
 * Ruta /outfit: slikanje outfita → prepoznavanje → potvrda (uz zamjenu komada) → spremanje nošenja.
 * Faza se izvodi iz stanja: nema slike = slikanje, `preview` = obrada, `shot` = potvrda, `swapKey` = zamjena.
 */
export function OutfitPage() {
  const navigate = useNavigate();
  const { vision } = useServices();
  const { items, stats, today, isLoading } = useWardrobe();
  const profile = useProfile();
  const logWear = useLogWear();

  const [preview, setPreview] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [shot, setShot] = useState<Shot | null>(null);
  const [entries, setEntries] = useState<OutfitEntry[]>([]);
  /** Ključ retka koji se zamjenjuje; 'dodaj' = dodavanje komada koji model nije prepoznao. */
  const [swapKey, setSwapKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [score] = useState(overallScore);
  /** Redni broj zadnje obrade: rezultat starije (otkazane) obrade se zanemaruje. */
  const job = useRef(0);

  // Privremene adrese slika oslobađaju se čim se zamijene ili ekran nestane.
  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);
  useEffect(() => () => {
    if (shot) [shot.photoUrl, ...shot.cropUrls].forEach((url) => URL.revokeObjectURL(url));
  }, [shot]);

  const wearCounts = useMemo(() => new Map<Id, number>([...stats].map(([id, stat]) => [id, stat.wearCount])), [stats]);
  const keepPhoto = (profile.data ?? DEFAULT_PROFILE).keepOutfitPhotos;

  async function handlePhoto(file: Blob) {
    const mine = ++job.current;
    setError(null);
    setProgress(null);
    setPreview(URL.createObjectURL(file));
    try {
      const detection = await vision.detectGarments(file, (percent) => {
        if (job.current === mine) setProgress(percent);
      });
      if (job.current !== mine) return;
      const suggestions = suggestOutfit(detection.garments, items, wearCounts);
      const cropUrls = new Map<GarmentPart, string>();
      for (const suggestion of suggestions) {
        const garment = detection.garments.find((g) => g.part === suggestion.part);
        if (garment) cropUrls.set(suggestion.part, URL.createObjectURL(garment.crop));
      }
      setEntries(buildEntries(suggestions, cropUrls));
      setShot({ photo: detection.photo, photoUrl: URL.createObjectURL(detection.photo), cropUrls: [...cropUrls.values()] });
      setPreview(null);
    } catch (e) {
      if (job.current !== mine) return;
      setError(`Prepoznavanje nije uspjelo (${e instanceof Error ? e.message : 'nepoznata greška'}). Outfit je moguće odabrati i ručno.`);
      setPreview(null);
    }
  }

  /** Odustani od obrade ili odbaci rezultat i vrati se na slikanje. */
  function backToCapture() {
    job.current += 1;
    setPreview(null);
    setShot(null);
    setEntries([]);
    setSwapKey(null);
    setError(null);
  }

  async function confirm() {
    if (!shot) return;
    setError(null);
    try {
      await logWear.mutateAsync({ wornOn: today, itemIds: finalItemIds(entries), source: 'photo', photoKey: null, photo: keepPhoto ? shot.photo : null });
      appendScore(scoreEntries(entries));
      navigate('/');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Spremanje nije uspjelo.');
    }
  }

  if (shot && swapKey) {
    const entry = swapKey === 'dodaj' ? null : (entries.find((e) => e.key === swapKey) ?? null);
    return (
      <SwapView
        // key: kad se promijeni redak, odabir i pretraga kreću iznova
        key={swapKey}
        entry={entry}
        items={items}
        stats={stats}
        onPick={(itemId) => {
          setEntries((current) => (entry ? chooseItem(current, entry.key, itemId) : addManual(current, itemId)));
          setSwapKey(null);
        }}
        onRemove={() => {
          if (entry) setEntries((current) => removeEntry(current, entry.key));
          setSwapKey(null);
        }}
        onBack={() => setSwapKey(null)}
      />
    );
  }

  if (shot) {
    return (
      <ConfirmView
        photoUrl={shot.photoUrl}
        entries={entries}
        items={items}
        stats={stats}
        keepPhoto={keepPhoto}
        score={score}
        saving={logWear.isPending}
        error={error}
        onChoose={(key, itemId) => setEntries((current) => chooseItem(current, key, itemId))}
        onSwap={setSwapKey}
        onRemove={(key) => setEntries((current) => removeEntry(current, key))}
        onAdd={() => setSwapKey('dodaj')}
        onRetake={backToCapture}
        onConfirm={() => void confirm()}
      />
    );
  }

  if (preview) return <ProcessingView previewUrl={preview} progress={progress} onCancel={backToCapture} />;

  return <CaptureView loading={isLoading} hasItems={items.length > 0} error={error} onPhoto={(file) => void handlePhoto(file)} />;
}
