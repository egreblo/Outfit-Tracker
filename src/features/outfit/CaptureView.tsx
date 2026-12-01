import { useRef, type ChangeEvent } from 'react';
import { Button, LinkButton } from '@/ui/Button';
import { EmptyState, Page, PageHeader, Spinner } from '@/ui/Page';
import styles from './outfit.module.css';

interface CaptureViewProps {
  /** Ormar se još učitava. */
  loading: boolean;
  /** Ima li u ormaru komada s kojima se slika može usporediti. */
  hasItems: boolean;
  /** Poruka o grešci prethodnog pokušaja. */
  error: string | null;
  onPhoto: (photo: Blob) => void;
}

/**
 * Prvi korak: slikanje outfita. "Slikaj" otvara kameru uređaja (prednju), "Iz galerije" bira postojeću sliku.
 * Namjerno se koristi kamera uređaja, a ne pregled u aplikaciji: ondje su mjerač vremena i zadana postavka za cijelu osobu.
 */
export function CaptureView({ loading, hasItems, error, onPhoto }: CaptureViewProps) {
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);

  function fromInput(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ''; // dopusti ponovni odabir iste datoteke
    if (file) onPhoto(file);
  }

  return (
    <Page withTabBar={false}>
      <PageHeader title="Slikaj outfit" backTo="/" size="lg" />

      {loading ? (
        <Spinner />
      ) : !hasItems ? (
        <EmptyState title="Ormar je prazan" text="Prepoznavanje uspoređuje sliku s komadima iz ormara. Prvo dodaj nekoliko komada." actionLabel="Dodaj komad" actionTo="/dodaj" />
      ) : (
        <section className="card stack">
          <h2 className="title-md">Kako do dobre slike</h2>
          <ul className={styles.tips}>
            <li>Neka se vide glava i noge, cijela osoba.</li>
            <li>Mirna pozadina i dobro svjetlo daju bolji rezultat.</li>
            <li>Slika se analizira u pregledniku i ne šalje se vanjskim servisima.</li>
          </ul>
          <div className={styles.actions}>
            <Button icon="camera" block onClick={() => cameraRef.current?.click()}>
              Slikaj
            </Button>
            <Button variant="secondary" icon="image" block onClick={() => galleryRef.current?.click()}>
              Iz galerije
            </Button>
          </div>
          {/* "capture" na mobitelu otvara prednju kameru, na računalu običan odabir datoteke */}
          <input ref={cameraRef} type="file" accept="image/*" capture="user" hidden onChange={fromInput} />
          <input ref={galleryRef} type="file" accept="image/*" hidden onChange={fromInput} />
        </section>
      )}

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      <LinkButton to="/nosim" variant="ghost" block>
        Odaberi komade ručno
      </LinkButton>
    </Page>
  );
}
