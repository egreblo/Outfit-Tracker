import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FORGOTTEN_AFTER_DAYS,
  SLOT_ORDER,
  generateOutfit,
  itemFitsWeather,
  mulberry32,
  rankCandidates,
  weatherNeeds,
  type GeneratedOutfit,
  type Id,
  type Item,
  type SlotId,
  type WeatherNeeds,
} from '@/domain';
import { slotLabel, tempBandLabel } from '@/i18n/hr';
import { useLogWear, useProfile, useWardrobe, useWeather } from '@/queries';
import { Button } from '@/ui/Button';
import { Chip, Pill } from '@/ui/Chip';
import { Icon } from '@/ui/Icon';
import { EmptyState, Page, PageHeader, Spinner } from '@/ui/Page';
import { Reel } from './Reel';
import styles from './generator.module.css';

/** Kad prognoza nije poznata, računamo sa svježim vremenom bez kiše. */
const FALLBACK_NEEDS: WeatherNeeds = { band: 'cool', rain: false, windy: false };

/** Dodatni slojevi i dodaci koje korisnik može uključiti. */
const EXTRA_SLOTS: SlotId[] = ['under', 'mid', 'neck', 'head', 'waist'];

const randomSeed = () => Math.floor(Math.random() * 2 ** 32);

/**
 * Generator outfita ("slot-mašina"): domena (src/domain/generator.ts) bira komade,
 * ovdje samo prikazujemo kolutove, zaključavanje i dodatne slojeve.
 */
export function GeneratorPage() {
  const { items, stats, today, isLoading } = useWardrobe();
  const profile = useProfile();
  const weather = useWeather(profile.data);
  const needs = useMemo(() => (weather.data ? weatherNeeds(weather.data) : FALLBACK_NEEDS), [weather.data]);
  const logWear = useLogWear();
  const navigate = useNavigate();

  const [initialSeed] = useState(randomSeed);
  const [locked, setLocked] = useState<Partial<Record<SlotId, Id>>>({});
  const [extras, setExtras] = useState<SlotId[]>([]);
  const [override, setOverride] = useState<GeneratedOutfit | null>(null);

  // Prvi outfit se izračuna iz podataka; nakon prve izmjene korisnika vrijedi `override`.
  const initial = useMemo(
    () => (items.length > 0 ? generateOutfit({ items, stats, needs }, mulberry32(initialSeed)) : null),
    [items, stats, needs, initialSeed],
  );
  const outfit = override ?? initial;
  const byId = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);

  const spin = () => setOverride(generateOutfit({ items, stats, needs, locked, extraSlots: extras }, mulberry32(randomSeed())));

  function toggleExtra(slot: SlotId) {
    if (!outfit) return;
    if (extras.includes(slot)) {
      const { [slot]: _removed, ...rest } = outfit.slots;
      setExtras(extras.filter((s) => s !== slot));
      setOverride({ ...outfit, slots: rest });
      setLocked(({ [slot]: _l, ...others }) => others);
    } else {
      const nextExtras = [...extras, slot];
      setExtras(nextExtras);
      // Postojeći komadi ostaju (zaključani samo za ovaj korak), bira se samo novi slot.
      setOverride(generateOutfit({ items, stats, needs, locked: { ...outfit.slots }, extraSlots: nextExtras }, mulberry32(randomSeed())));
    }
  }

  const chosen = outfit ? SLOT_ORDER.flatMap((slot) => (outfit.slots[slot] ? [{ slot, item: byId.get(outfit.slots[slot] as Id) }] : [])).filter((e): e is { slot: SlotId; item: Item } => Boolean(e.item)) : [];
  const chosenItems = chosen.map((c) => c.item);
  const forgottenCount = chosenItems.filter((i) => (stats.get(i.id)?.idleDays ?? 0) >= FORGOTTEN_AFTER_DAYS).length;
  const fitsWeather = chosenItems.length > 0 && chosenItems.every((i) => itemFitsWeather(i, needs));

  async function wearOutfit() {
    await logWear.mutateAsync({ wornOn: today, itemIds: chosenItems.map((i) => i.id), source: 'generator', photoKey: null });
    navigate('/');
  }

  return (
    <Page withTabBar={false}>
      <PageHeader
        title="Outfit iz ormara"
        backTo="/"
        size="lg"
        action={weather.data && <Pill>{weather.data.temperatureC}° · {tempBandLabel[needs.band]}</Pill>}
      />
      <p className="muted" style={{ fontSize: 13 }}>Zaključaj ono što želiš zadržati, ostalo se vrti.</p>

      {isLoading ? (
        <Spinner />
      ) : !outfit || chosen.length === 0 ? (
        <EmptyState title="Nema dovoljno komada" text="Dodaj nekoliko komada u ormar pa pokušaj ponovno." actionLabel="Dodaj komad" actionTo="/artikl/novi" />
      ) : (
        <>
          <div className={styles.extras} role="group" aria-label="Slojevi i dodaci">
            <span className="label">Slojevi i dodaci</span>
            {EXTRA_SLOTS.map((slot) => (
              <Chip key={slot} selected={extras.includes(slot)} icon={extras.includes(slot) ? 'check' : undefined} onClick={() => toggleExtra(slot)}>
                {extras.includes(slot) ? slotLabel[slot] : `+ ${slotLabel[slot]}`}
              </Chip>
            ))}
          </div>

          <div className={styles.machine}>
            {chosen.map(({ slot, item }) => {
              const others = chosenItems.filter((i) => i.id !== item.id);
              const ranked = rankCandidates(items, slot, needs, stats, others);
              const index = ranked.findIndex((i) => i.id === item.id);
              const prev = ranked.length > 1 ? ranked[(index - 1 + ranked.length) % ranked.length] : undefined;
              const next = ranked.length > 2 ? ranked[(index + 1) % ranked.length] : undefined;
              const idle = stats.get(item.id)?.idleDays ?? 0;
              return (
                <Reel
                  key={slot}
                  label={slotLabel[slot]}
                  current={item}
                  prev={prev}
                  next={next}
                  locked={Boolean(locked[slot])}
                  idleDays={idle >= FORGOTTEN_AFTER_DAYS ? idle : undefined}
                  onPick={(picked) => setOverride({ ...outfit, slots: { ...outfit.slots, [slot]: picked.id } })}
                  onToggleLock={() => setLocked((l) => ({ ...l, [slot]: l[slot] ? undefined : item.id }))}
                />
              );
            })}
          </div>

          <div className={styles.results}>
            {fitsWeather && (
              <span className={styles.good}><Icon name="check" size={14} strokeWidth={2.6} /> Odgovara vremenu</span>
            )}
            {outfit.score >= 0.65 && (
              <span className={styles.good}><Icon name="check" size={14} strokeWidth={2.6} /> Boje se slažu</span>
            )}
            {forgottenCount > 0 && (
              <span className={styles.forgotten}><Icon name="clock" size={14} /> Dugo nenošeno: {forgottenCount}</span>
            )}
          </div>

          <div className={styles.bar}>
            <Button variant="secondary" icon="dice" onClick={spin}>
              Zavrti
            </Button>
            <Button onClick={() => void wearOutfit()} disabled={logWear.isPending}>
              Nosim ovo danas
            </Button>
          </div>
        </>
      )}
    </Page>
  );
}
