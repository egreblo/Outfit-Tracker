import { useRef, type ChangeEvent } from 'react';
import { Link } from 'react-router-dom';
import type { Item } from '@/domain';
import { useCamera, type CameraStatus } from '@/lib/useCamera';
import { useImageUrl } from '@/queries';
import { GarmentIcon } from '@/ui/GarmentIcon';
import { Icon } from '@/ui/Icon';
import { takePickedFiles } from './pickedFiles';
import styles from './snimanje.module.css';

/** Obris majice u pregledu: pomoć pri kadriranju (ne ograničava što se smije slikati). */
const OUTLINE_PATH = 'M36 6 L50 22 L64 6 L88 20 L100 86 L86 90 L74 44 L76 96 L24 96 L26 44 L14 90 L0 86 L12 20 Z';

/** Poruke dok kamera uživo nije spremna. */
const NOT_READY: Record<Exclude<CameraStatus, 'ready'>, { title: string; text: string }> = {
  starting: { title: 'Kamera se pokreće…', text: 'Ako preglednik zatraži dopuštenje, dopusti pristup kameri.' },
  blocked: { title: 'Pristup kameri nije dopušten', text: 'Dopusti kameru u postavkama preglednika ili slikaj kamerom uređaja (okidač).' },
  unsupported: { title: 'Kamera uživo nije dostupna', text: 'Okidač otvara kameru uređaja. Slika se može odabrati i iz galerije.' },
};

interface CameraViewProps {
  lastSaved: Item | null;
  /** Greška prethodnog pokušaja (npr. slika se nije mogla obraditi). */
  error: string | null;
  onPhoto: (photo: Blob) => void;
  /** Slike odabrane iz galerije (može ih biti više odjednom). */
  onGallery: (photos: File[]) => void;
}

/**
 * Kamera uživo + okidač. Ako kamera uživo nije dostupna, okidač otvara kameru uređaja
 * (<input capture>), a "Iz galerije" bira postojeće slike (jednu ili više odjednom).
 */
export function CameraView({ lastSaved, error, onPhoto, onGallery }: CameraViewProps) {
  const { attachVideo, status, capture } = useCamera();
  const deviceCameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const shooting = useRef(false);
  const live = status === 'ready';

  function fromDeviceCamera(event: ChangeEvent<HTMLInputElement>) {
    const [file] = takePickedFiles(event);
    if (file) onPhoto(file);
  }

  function fromGallery(event: ChangeEvent<HTMLInputElement>) {
    const files = takePickedFiles(event);
    if (files.length > 0) onGallery(files);
  }

  async function shoot() {
    if (!live) {
      deviceCameraRef.current?.click();
      return;
    }
    if (shooting.current) return; // dvostruki dodir ne smije pokrenuti dvije obrade
    shooting.current = true;
    try {
      const photo = await capture();
      if (photo) onPhoto(photo);
    } finally {
      shooting.current = false;
    }
  }

  const note = status === 'ready' ? null : NOT_READY[status];

  return (
    <div className={styles.camera}>
      <div className={styles.viewfinder} data-live={live}>
        <video ref={attachVideo} className={styles.video} playsInline muted autoPlay hidden={!live} aria-label="Pregled kamere" />
        <span className={`${styles.corner} ${styles.cornerTL}`} />
        <span className={`${styles.corner} ${styles.cornerTR}`} />
        <span className={`${styles.corner} ${styles.cornerBL}`} />
        <span className={`${styles.corner} ${styles.cornerBR}`} />
        <svg className={styles.outline} viewBox="0 0 100 100" aria-hidden="true">
          <path d={OUTLINE_PATH} fill="none" stroke={live ? '#ffffff' : '#4E6A5F'} strokeWidth="1.2" strokeDasharray="3 3" strokeLinejoin="round" />
        </svg>
        {note ? (
          <>
            <div className={styles.viewTitle} role="status">
              {note.title}
            </div>
            <div className={styles.viewText}>{note.text}</div>
          </>
        ) : (
          <div className={styles.liveHint}>Stavi komad pred kameru. Pozadina ne mora biti bijela, automatski se uklanja.</div>
        )}
      </div>

      {error && (
        <p className={styles.cameraError} role="alert">
          {error}
        </p>
      )}
      {lastSaved && <LastSaved item={lastSaved} />}

      <div className={styles.controls}>
        <Link to="/artikl/novi" className={`${styles.linkButton} ${styles.linkStart}`}>
          Bez slikanja
        </Link>
        <button type="button" className={styles.shutter} aria-label="Slikaj komad" onClick={() => void shoot()} />
        <button type="button" className={`${styles.linkButton} ${styles.linkEnd} ${styles.linkStack}`} onClick={() => galleryRef.current?.click()}>
          Iz galerije
          <span className={styles.linkCaption}>više slika odjednom</span>
        </button>
      </div>

      {/* "capture" na mobitelu otvara kameru uređaja, na računalu običan odabir datoteke */}
      <input ref={deviceCameraRef} type="file" accept="image/*" capture="environment" hidden onChange={fromDeviceCamera} />
      <input ref={galleryRef} type="file" accept="image/*" multiple hidden onChange={fromGallery} />
    </div>
  );
}

/** Traka "Zadnje spremljeno" — brz put do uređivanja upravo spremljenog komada. */
function LastSaved({ item }: { item: Item }) {
  const image = useImageUrl(item.photoKey);
  return (
    <Link to={`/artikl/${item.id}`} className={styles.lastSaved}>
      <span className={styles.lastThumb} style={image.data ? undefined : { color: item.color.hex }}>
        {image.data ? <img src={image.data} alt="" /> : <GarmentIcon kind={item.kind} size={26} />}
      </span>
      <span className={styles.lastText}>
        <span className={styles.lastLabel}>Zadnje spremljeno</span>
        <span className={styles.lastName}>{item.name}</span>
      </span>
      <span className={styles.lastEdit}>
        Uredi
        <Icon name="chevron" size={16} />
      </span>
    </Link>
  );
}
