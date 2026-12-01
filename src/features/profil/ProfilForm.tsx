import { useState } from 'react';
import type { GeoPlace, Gender, Profile } from '@/domain';
import { GENDERS } from '@/domain';
import { genderLabel } from '@/i18n/hr';
import { useAuthActions, useAuthSession, useSaveProfile, useServices } from '@/queries';
import { Button } from '@/ui/Button';
import { Group, Switch, TextField } from '@/ui/Field';
import { Silhouette, type SilhouetteGarment } from '@/ui/silhouette/Silhouette';
import styles from './profil.module.css';

/** Primjer outfita na pregledu siluete (samo za prikaz proporcija). */
const PREVIEW_GARMENTS: SilhouetteGarment[] = [
  { styleVariant: 'tee-short', colorHex: '#F7F5EE', layer: 'base' },
  { styleVariant: 'pants-straight', colorHex: '#7C97B5', layer: null },
  { styleVariant: 'sneakers', colorHex: '#2B2B2B', layer: null },
];

function ratioLabel(value: number): string {
  if (value <= -60) return 'Kraće noge';
  if (value < -15) return 'Malo kraće noge';
  if (value <= 15) return 'Prosječno';
  if (value < 60) return 'Malo duže noge';
  return 'Duže noge';
}

export function ProfilForm({ initial }: { initial: Profile }) {
  const { weather, mode } = useServices();
  const { session } = useAuthSession();
  const { signOut } = useAuthActions();
  const saveProfile = useSaveProfile();

  const [draft, setDraft] = useState<Profile>(initial);
  const [cityQuery, setCityQuery] = useState(initial.city);
  const [places, setPlaces] = useState<GeoPlace[]>([]);
  const [searching, setSearching] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = <K extends keyof Profile>(key: K, value: Profile[K]) => {
    setDraft((d) => ({ ...d, [key]: value }));
    setSaved(false);
  };

  async function searchCity() {
    setSearching(true);
    setError(null);
    try {
      setPlaces(await weather.searchPlace(cityQuery));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Pretraga nije uspjela.');
    } finally {
      setSearching(false);
    }
  }

  async function save() {
    setError(null);
    try {
      await saveProfile.mutateAsync(draft);
      setSaved(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Spremanje nije uspjelo.');
    }
  }

  return (
    <>
      <section className="card stack">
        <h2 className="title-md">Osobni podaci</h2>
        <TextField label="Ime" value={draft.displayName} onChange={(e) => set('displayName', e.target.value)} />
        <TextField label="E-mail" type="email" value={session?.email ?? ''} readOnly />
        <div className={styles.twoCols}>
          <TextField label="Datum rođenja" type="date" value={draft.birthDate ?? ''} onChange={(e) => set('birthDate', e.target.value || null)} />
          <TextField label="Visina (cm)" inputMode="numeric" value={draft.heightCm ?? ''} onChange={(e) => set('heightCm', e.target.value ? Number(e.target.value) || null : null)} />
        </div>
        <div className="stack" style={{ '--gap': '8px' } as React.CSSProperties}>
          <TextField label="Grad (za prognozu)" value={cityQuery} onChange={(e) => setCityQuery(e.target.value)} />
          <Button variant="secondary" disabled={searching || cityQuery.trim().length < 2} onClick={() => void searchCity()}>
            {searching ? 'Tražim…' : 'Pronađi grad'}
          </Button>
          {places.length > 0 && (
            <ul className={styles.places}>
              {places.map((p) => (
                <li key={`${p.latitude},${p.longitude}`}>
                  <button
                    type="button"
                    onClick={() => {
                      setDraft((d) => ({ ...d, city: p.name, latitude: p.latitude, longitude: p.longitude }));
                      setCityQuery(p.name);
                      setPlaces([]);
                      setSaved(false);
                    }}
                  >
                    {p.name}{p.country ? `, ${p.country}` : ''}
                  </button>
                </li>
              ))}
            </ul>
          )}
          <span className="muted" style={{ fontSize: 12 }}>Odabrano: {draft.city}</span>
        </div>
      </section>

      <section className="card stack">
        <h2 className="title-md">Spol i silueta</h2>
        <div className={styles.silhouetteRow}>
          <div className="stack" style={{ flex: 1, minWidth: 0 }}>
            <Group label="Spol">
              <div className="stack" style={{ '--gap': '8px' } as React.CSSProperties}>
                {GENDERS.map((g: Gender) => (
                  <button key={g} type="button" aria-pressed={draft.gender === g} className={styles.radio} onClick={() => set('gender', g)}>
                    <span className={styles.radioDot} />
                    {genderLabel[g]}
                  </button>
                ))}
              </div>
            </Group>
            <p className="muted" style={{ fontSize: 12 }}>Odabir određuje siluetu na početnoj stranici, na kojoj se prikazuje jučerašnji outfit.</p>
          </div>
          <div className={styles.preview}>
            <Silhouette gender={draft.gender} legTorsoRatio={draft.legTorsoRatio} garments={PREVIEW_GARMENTS} label="Pregled siluete" />
          </div>
        </div>

        <div className="stack" style={{ '--gap': '8px' } as React.CSSProperties}>
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <label htmlFor="omjer" className="label">Omjer nogu i trupa</label>
            <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--brand)' }}>{ratioLabel(draft.legTorsoRatio)}</span>
          </div>
          <input
            id="omjer"
            type="range"
            min={-100}
            max={100}
            step={5}
            value={draft.legTorsoRatio}
            aria-valuetext={ratioLabel(draft.legTorsoRatio)}
            onChange={(e) => set('legTorsoRatio', Number(e.target.value))}
            className={styles.slider}
          />
          <div className="row" style={{ justifyContent: 'space-between', fontSize: 12 }}>
            <span className="muted">Kraće noge</span>
            <span className="muted">Prosječno</span>
            <span className="muted">Duže noge</span>
          </div>
          <p className="muted" style={{ fontSize: 12 }}>Prilagodi tako da silueta što više liči na tebe. Promjena se odmah vidi u pregledu i na početnoj stranici.</p>
        </div>
      </section>

      <section className="card stack">
        <h2 className="title-md">Postavke</h2>
        <Switch
          label="Jutarnja obavijest"
          description="Podsjetnik za outfit svakog jutra"
          checked={draft.reminderTime !== null}
          onChange={(on) => set('reminderTime', on ? '07:30' : null)}
        />
        {draft.reminderTime !== null && (
          <TextField label="Vrijeme obavijesti" type="time" value={draft.reminderTime} onChange={(e) => set('reminderTime', e.target.value || null)} />
        )}
        <Switch
          label="Čuvaj slike outfita"
          description="Isključeno: slika se briše čim potvrdiš outfit"
          checked={draft.keepOutfitPhotos}
          onChange={(on) => set('keepOutfitPhotos', on)}
        />
      </section>

      {error && <p role="alert" style={{ color: 'var(--accent)', fontWeight: 600 }}>{error}</p>}
      <Button block disabled={saveProfile.isPending} onClick={() => void save()}>
        {saveProfile.isPending ? 'Spremam…' : saved ? 'Spremljeno ✓' : 'Spremi promjene'}
      </Button>

      <section className="stack">
        {mode === 'demo' ? (
          <p className="muted" style={{ fontSize: 13 }}>
            Demo način: podaci su samo na ovom uređaju i nema prijave. Za pravi račun i sinkronizaciju podesi Supabase (vidi docs/POSTAVLJANJE.md).
          </p>
        ) : (
          <Button variant="secondary" icon="logout" block onClick={() => void signOut()}>
            Odjava
          </Button>
        )}
        <p className="muted" style={{ fontSize: 12, textAlign: 'center' }}>
          Podaci o vremenu: <a href="https://open-meteo.com/" style={{ textDecoration: 'underline' }}>Open-Meteo.com</a> (CC BY 4.0)
        </p>
      </section>
    </>
  );
}
