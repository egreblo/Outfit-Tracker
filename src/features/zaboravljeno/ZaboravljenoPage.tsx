import { useMemo, useReducer } from 'react';
import {
  INITIAL_ESCALATION,
  escalationReducer,
  forgottenItems,
  generateOutfit,
  itemSlot,
  mulberry32,
  suggestDecision,
  weatherNeeds,
  type Decision,
  type ForgottenEntry,
  type Item,
  type QuizAnswers,
  type Reason,
  type WeatherNeeds,
} from '@/domain';
import { formatDays } from '@/lib/format';
import { useArchiveItem, useProfile, useWardrobe, useWeather } from '@/queries';
import { Button } from '@/ui/Button';
import { Chip } from '@/ui/Chip';
import { GarmentIcon } from '@/ui/GarmentIcon';
import { EmptyState, Page, PageHeader, Spinner } from '@/ui/Page';
import styles from './zaboravljeno.module.css';

const FALLBACK_NEEDS: WeatherNeeds = { band: 'cool', rain: false, windy: false };

const REASONS: Array<{ id: Reason; label: string }> = [
  { id: 'forgot', label: 'Zaboravio/la sam na njega' },
  { id: 'dislike', label: 'Ne sviđa mi se više' },
  { id: 'no_pairing', label: 'Ne znam što uz njega' },
];

const QUIZ: Array<{ key: keyof QuizAnswers; label: string }> = [
  { key: 'fit', label: 'Odgovara li ti kroj?' },
  { key: 'color', label: 'Sviđa li ti se boja?' },
  { key: 'comfort', label: 'Je li udoban?' },
  { key: 'style', label: 'Odgovara li tvom stilu?' },
];

/** Prikaz komada s ikonom u njegovoj boji. */
function Mini({ item }: { item: Item }) {
  return (
    <span className={styles.mini} style={{ background: item.color.hex }}>
      <GarmentIcon kind={item.kind} size={22} />
    </span>
  );
}

/**
 * Zaboravljeno: komadi koji dugo nisu nošeni + eskalacija u 3 koraka
 * (razlog -> kombinacije -> kviz -> odluka). Logika je u domeni (domain/forgotten.ts).
 */
export function ZaboravljenoPage() {
  const { items, stats, today, isLoading } = useWardrobe();
  const profile = useProfile();
  const weather = useWeather(profile.data);
  const needs = weather.data ? weatherNeeds(weather.data) : FALLBACK_NEEDS;
  const archive = useArchiveItem();
  const [state, dispatch] = useReducer(escalationReducer, INITIAL_ESCALATION);

  const forgotten = useMemo(() => forgottenItems(items, stats, today), [items, stats, today]);
  const current: ForgottenEntry | undefined = forgotten[0];

  // Dvije kombinacije u kojima je zaboravljeni komad zaključan (fiksni seedovi = stabilan prikaz).
  const combos = useMemo(() => {
    if (!current) return [];
    const locked = { [itemSlot(current.item)]: current.item.id };
    return [11, 29].map((seed) => generateOutfit({ items, stats, needs, locked }, mulberry32(seed)));
  }, [current, items, stats, needs]);

  async function decide(decision: Decision) {
    if (!current) return;
    if (decision === 'donate' || decision === 'sell') {
      await archive.mutateAsync({ id: current.item.id, reason: decision === 'donate' ? 'donated' : 'sold' });
      dispatch({ type: 'reset' });
      return;
    }
    dispatch({ type: 'decide', decision });
  }

  return (
    <Page>
      <PageHeader title="Zaboravljeno" />
      <p className="muted" style={{ marginTop: -8 }}>Komadi koje dugo nisi nosio/la. Bez osuđivanja, samo podaci.</p>

      {isLoading ? (
        <Spinner />
      ) : !current ? (
        <EmptyState title="Sve se nosi" text="Nema komada koji su dugo nenošeni. Odlično!" />
      ) : (
        <>
          <section className="card stack">
            <div className="row" style={{ '--gap': '14px' } as React.CSSProperties}>
              <div className={styles.hero} style={{ background: current.item.color.hex }}>
                <GarmentIcon kind={current.item.kind} size={38} />
              </div>
              <div className="stack" style={{ '--gap': '4px' } as React.CSSProperties}>
                <span className="title-md" style={{ fontSize: 20 }}>{current.item.name}</span>
                <span style={{ color: 'var(--accent)', fontWeight: 600, fontSize: 14 }}>Nije nošeno {formatDays(current.idleDays)}</span>
                <span className="muted" style={{ fontSize: 12 }}>nošeno {stats.get(current.item.id)?.wearCount ?? 0}×</span>
              </div>
            </div>

            {state.step === 1 && (
              <div className="stack" style={{ '--gap': '8px' } as React.CSSProperties}>
                <span className="label">Korak 1 od 3 · Što se dogodilo?</span>
                {REASONS.map((r) => (
                  <button key={r.id} type="button" className={styles.option} onClick={() => dispatch({ type: 'answer', reason: r.id })}>
                    {r.label}
                  </button>
                ))}
                <Button variant="ghost" onClick={() => void decide('keep_sentimental')}>
                  Zadržavam ga iz sentimentalnih razloga
                </Button>
              </div>
            )}

            {state.step === 2 && (
              <div className="stack" style={{ '--gap': '12px' } as React.CSSProperties}>
                <span className="label">Korak 2 od 3 · Kombinacije iz tvog ormara</span>
                {combos.map((combo, i) => (
                  <div key={i} className={styles.combo}>
                    {Object.values(combo.slots).map((id) => {
                      const item = items.find((x) => x.id === id);
                      return item ? (
                        <span key={id} className={styles.comboItem}>
                          <Mini item={item} />
                          {item.name}
                        </span>
                      ) : null;
                    })}
                  </div>
                ))}
                <Button block onClick={() => dispatch({ type: 'continue' })}>Dalje</Button>
              </div>
            )}

            {state.step === 3 && (
              <div className="stack" style={{ '--gap': '12px' } as React.CSSProperties}>
                <span className="label">Korak 3 od 3 · Kratki kviz</span>
                {QUIZ.map((q) => (
                  <div key={q.key} className="row" style={{ justifyContent: 'space-between' }}>
                    <span style={{ fontSize: 14 }}>{q.label}</span>
                    <div className="row" style={{ '--gap': '6px' } as React.CSSProperties}>
                      <Chip selected={state.quiz[q.key] === true} onClick={() => dispatch({ type: 'quiz', key: q.key, value: true })}>Da</Chip>
                      <Chip selected={state.quiz[q.key] === false} onClick={() => dispatch({ type: 'quiz', key: q.key, value: false })}>Ne</Chip>
                    </div>
                  </div>
                ))}
                {Object.keys(state.quiz).length > 0 && (
                  <p className="muted" style={{ fontSize: 13 }}>
                    Prema odgovorima: {suggestDecision(state.quiz) === 'keep' ? 'vrijedi ga zadržati i češće nositi.' : 'možda je vrijeme da nađe novi dom.'}
                  </p>
                )}
                <div className={styles.decisions}>
                  <Button variant="secondary" onClick={() => void decide('keep')}>Zadrži</Button>
                  <Button variant="secondary" onClick={() => void decide('donate')}>Doniraj</Button>
                  <Button variant="secondary" onClick={() => void decide('sell')}>Prodaj</Button>
                </div>
              </div>
            )}

            {state.step === 'done' && (
              <div className="stack" style={{ '--gap': '8px' } as React.CSSProperties}>
                <p>
                  {state.decision === 'keep_sentimental' ? 'Zadržano iz sentimentalnih razloga.' : 'Zadržano. Pokušaj ga uskoro obući.'}
                </p>
                <Button variant="secondary" onClick={() => dispatch({ type: 'reset' })}>Natrag</Button>
              </div>
            )}
          </section>

          {forgotten.length > 1 && (
            <section className="stack" style={{ '--gap': '8px' } as React.CSSProperties}>
              <h2 className="title-md" style={{ fontSize: 15 }}>Još čeka</h2>
              {forgotten.slice(1).map(({ item, idleDays }) => (
                <div key={item.id} className={styles.waiting}>
                  <Mini item={item} />
                  <span style={{ flex: 1, fontSize: 14, fontWeight: 600 }}>{item.name}</span>
                  <span className="muted" style={{ fontSize: 13 }}>{formatDays(idleDays)}</span>
                </div>
              ))}
            </section>
          )}
        </>
      )}
    </Page>
  );
}
