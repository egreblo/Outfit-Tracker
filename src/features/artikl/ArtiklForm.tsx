import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ARCHIVE_REASONS,
  CONDITIONS,
  FITS,
  KIND_CATEGORY_IDS,
  KIND_INFO,
  KINDS_BY_CATEGORY,
  SEASONS,
  TEMP_BANDS,
  categoryOfKind,
  colorRef,
  firstKindOf,
  type ArchiveReason,
  type Id,
} from '@/domain';
import {
  archiveReasonLabel,
  colorLabel,
  conditionLabel,
  fitLabel,
  kindCategoryLabel,
  kindLabel,
  seasonLabel,
  styleLabel,
  tempBandLabel,
  tempBandRange,
} from '@/i18n/hr';
import { useArchiveItem, useImageUrl, useRemoveItem, useSaveItem, useServices } from '@/queries';
import { Button } from '@/ui/Button';
import { Chip } from '@/ui/Chip';
import { ColorPicker } from '@/ui/ColorPicker';
import { FieldRow, Group, Switch, TextArea, TextField } from '@/ui/Field';
import { Page, PageHeader } from '@/ui/Page';
import { GarmentPreview } from '@/ui/silhouette/GarmentPreview';
import { PhotoPicker } from './PhotoPicker';
import { applyKind, draftToNewItem, suggestName, withColor, type ItemDraft } from '../shared/itemDraft';
import styles from './artikl.module.css';

const SIZES = ['XS', 'S', 'M', 'L', 'XL'];
const MATERIALS = ['Pamuk', 'Vuna', 'Poliester', 'Lan', 'Traper', 'Koža'];

function toggle<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

interface ArtiklFormProps {
  initial: ItemDraft;
  /** Ako je zadano, uređuje se postojeći predmet. */
  itemId?: Id;
}

export function ArtiklForm({ initial, itemId }: ArtiklFormProps) {
  const navigate = useNavigate();
  const { vision } = useServices();
  const save = useSaveItem();
  const archive = useArchiveItem();
  const remove = useRemoveItem();

  const [draft, setDraft] = useState<ItemDraft>(initial);
  const [photo, setPhoto] = useState<{ blob: Blob; url: string } | null>(null);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [archiveReason, setArchiveReason] = useState<ArchiveReason | null>(null);
  const [error, setError] = useState<string | null>(null);

  const existingImage = useImageUrl(draft.photoKey);
  const imageUrl = photo?.url ?? existingImage.data ?? null;

  // Oslobodi privremenu adresu nove slike kad se zamijeni ili ekran zatvori.
  useEffect(() => () => {
    if (photo) URL.revokeObjectURL(photo.url);
  }, [photo]);

  const set = <K extends keyof ItemDraft>(key: K, value: ItemDraft[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const category = categoryOfKind(draft.kind);
  const kindsInCategory = KINDS_BY_CATEGORY[category];
  const variants = KIND_INFO[draft.kind].styleVariants;

  async function handleFile(file: File) {
    setProcessing(true);
    setProgress(null);
    setError(null);
    try {
      const cutout = await vision.removeBackground(file, setProgress);
      const sample = await vision.dominantColor(cutout);
      setPhoto({ blob: cutout, url: URL.createObjectURL(cutout) });
      setDraft((d) => withColor(d, sample));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Slika se nije mogla obraditi.');
    } finally {
      setProcessing(false);
      setProgress(null);
    }
  }

  /**
   * Slika je uređena gumicom. Spremljenom artiklu se nova slika sprema odmah, a stara briše (isto kao pri
   * zamjeni slike); ostale nespremljene izmjene u formi ostaju kakve jesu. Ako je slika tek odabrana i još nije
   * spremljena, samo se zamjenjuje i sprema zajedno s artiklom. Greška se prikazuje u uređivaču.
   */
  async function handlePhotoEdited(edited: Blob) {
    if (itemId && !photo) {
      const saved = await save.mutateAsync({ id: itemId, values: draftToNewItem(initial, suggestName(initial)), photo: edited, previousPhotoKey: draft.photoKey });
      set('photoKey', saved.photoKey);
    } else {
      setPhoto({ blob: edited, url: URL.createObjectURL(edited) });
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      await save.mutateAsync({ id: itemId, values: draftToNewItem(draft, suggestName(draft)), photo: photo?.blob ?? null, previousPhotoKey: initial.photoKey });
      navigate('/ormar');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Spremanje nije uspjelo.');
    }
  }

  async function archiveItem() {
    if (!itemId || !archiveReason) return;
    await archive.mutateAsync({ id: itemId, reason: archiveReason });
    navigate('/ormar');
  }

  async function removeItem() {
    if (!itemId || !window.confirm('Trajno obrisati ovaj artikl i njegovu povijest nošenja?')) return;
    await remove.mutateAsync(itemId);
    navigate('/ormar');
  }

  return (
    <Page withTabBar={false}>
      <PageHeader title={itemId ? 'Uredi artikl' : 'Novi artikl'} backTo="/ormar" size="lg" />

      <form className="stack" onSubmit={submit}>
        <section className="card stack">
          <PhotoPicker
            imageUrl={imageUrl}
            processing={processing}
            progress={progress}
            onFile={(file) => void handleFile(file)}
            onEdit={handlePhotoEdited}
            onRemove={() => {
              setPhoto(null);
              set('photoKey', null);
            }}
          />
          {!imageUrl && <p className={styles.note}>Bez slike artikl se prikazuje kao ilustracija u odabranoj boji. Sliku možeš dodati kasnije.</p>}
          {error && <p role="alert" style={{ color: 'var(--accent)', fontWeight: 600 }}>{error}</p>}
        </section>

        <section className="card stack">
          <h2 className="title-md">Osnovno</h2>
          <TextField label="Naziv" placeholder="npr. Plava košulja" value={draft.name} onChange={(e) => set('name', e.target.value)} />

          <Group label="Kategorija">
            <div className={styles.chips}>
              {KIND_CATEGORY_IDS.map((id) => (
                <Chip key={id} selected={category === id} onClick={() => setDraft((d) => applyKind(d, firstKindOf(id)))}>
                  {kindCategoryLabel[id]}
                </Chip>
              ))}
            </div>
          </Group>

          {kindsInCategory.length > 1 && (
            <Group label="Vrsta">
              <div className={styles.chips}>
                {kindsInCategory.map((kind) => (
                  <Chip key={kind} selected={draft.kind === kind} onClick={() => setDraft((d) => applyKind(d, kind))}>
                    {kindLabel[kind]}
                  </Chip>
                ))}
              </div>
            </Group>
          )}

          {variants.length > 1 && (
            <Group label="Izgled na silueti">
              <div className={styles.variants}>
                {variants.map((variant) => (
                  <button key={variant} type="button" aria-pressed={draft.styleVariant === variant} className={styles.variant} onClick={() => set('styleVariant', variant)}>
                    <GarmentPreview variant={variant} colorHex={draft.colorHex} />
                    <span>{styleLabel[variant]}</span>
                  </button>
                ))}
              </div>
            </Group>
          )}

          <Group label="Boja">
            <ColorPicker value={draft.colorName} onChange={(name) => setDraft((d) => withColor(d, colorRef(name)))} />
            <span className="muted" style={{ fontSize: 12 }}>Odabrano: {colorLabel[draft.colorName]}</span>
          </Group>
        </section>

        <section className="card stack">
          <h2 className="title-md">Sezona i vrijeme</h2>
          <Group label="Sezona">
            <div className={styles.chips}>
              {SEASONS.map((s) => (
                <Chip key={s} selected={draft.seasons.includes(s)} onClick={() => set('seasons', toggle(draft.seasons, s))}>
                  {seasonLabel[s]}
                </Chip>
              ))}
            </div>
          </Group>
          <Group label="Za koje vrijeme">
            <div className={styles.chips}>
              {TEMP_BANDS.map((b) => (
                <Chip key={b} selected={draft.tempBands.includes(b)} onClick={() => set('tempBands', toggle(draft.tempBands, b))}>
                  {tempBandLabel[b]} · {tempBandRange[b]}
                </Chip>
              ))}
            </div>
            <span className="muted" style={{ fontSize: 12 }}>Prijedlozi za današnje vrijeme koriste ove oznake.</span>
          </Group>
          <Switch label="Nepropusno / za kišu" description="Predlaže se i kad pada kiša" checked={draft.waterproof} onChange={(v) => set('waterproof', v)} />
        </section>

        <section className="card stack">
          <h2 className="title-md">Marka i veličina</h2>
          <TextField label="Marka" hint="nije obavezno" placeholder="npr. Zara" value={draft.brand} onChange={(e) => set('brand', e.target.value)} />
          <Group label="Veličina" hint="nije obavezno">
            <div className={styles.chips}>
              {SIZES.map((s) => (
                <Chip key={s} selected={draft.size === s} onClick={() => set('size', draft.size === s ? '' : s)}>
                  {s}
                </Chip>
              ))}
            </div>
            <input className={styles.inline} aria-label="Druga veličina" placeholder="ili upiši (npr. 38)" value={SIZES.includes(draft.size) ? '' : draft.size} onChange={(e) => set('size', e.target.value)} />
          </Group>
          <Group label="Fit" hint="nije obavezno">
            <div className={styles.chips}>
              {FITS.map((f) => (
                <Chip key={f} selected={draft.fit === f} onClick={() => set('fit', draft.fit === f ? null : f)}>
                  {fitLabel[f]}
                </Chip>
              ))}
            </div>
          </Group>
          <Group label="Materijal" hint="nije obavezno">
            <div className={styles.chips}>
              {MATERIALS.map((m) => (
                <Chip key={m} selected={draft.material === m} onClick={() => set('material', draft.material === m ? '' : m)}>
                  {m}
                </Chip>
              ))}
            </div>
          </Group>
        </section>

        <section className="card stack">
          <h2 className="title-md">Kupnja i bilješke</h2>
          <Group label="Stanje">
            <div className={styles.chips}>
              {CONDITIONS.map((c) => (
                <Chip key={c} selected={draft.condition === c} onClick={() => set('condition', c)}>
                  {conditionLabel[c]}
                </Chip>
              ))}
            </div>
          </Group>
          <FieldRow>
            <TextField label="Cijena (€)" inputMode="decimal" placeholder="0,00" value={draft.price} onChange={(e) => set('price', e.target.value)} />
            <TextField label="Datum kupnje" type="date" value={draft.purchasedOn} onChange={(e) => set('purchasedOn', e.target.value)} />
          </FieldRow>
          <TextField label="Trgovina" hint="nije obavezno" placeholder="npr. trgovina ili webshop" value={draft.store} onChange={(e) => set('store', e.target.value)} />
          <TextArea label="Bilješka" hint="nije obavezno" placeholder="Savjeti za pranje, popravci, kad se nosi…" value={draft.notes} onChange={(e) => set('notes', e.target.value)} />
        </section>

        {itemId && (
          <section className="card stack">
            <h2 className="title-md">Arhiva</h2>
            <p className="muted">Kad artikl više ne nosiš, arhiviraj ga uz razlog. Povijest nošenja ostaje sačuvana.</p>
            <div className={styles.chips}>
              {ARCHIVE_REASONS.map((r) => (
                <Chip key={r} selected={archiveReason === r} onClick={() => setArchiveReason(archiveReason === r ? null : r)}>
                  {archiveReasonLabel[r]}
                </Chip>
              ))}
            </div>
            <Button variant="secondary" icon="archive" block disabled={!archiveReason} onClick={() => void archiveItem()}>
              Arhiviraj artikl
            </Button>
            <Button variant="danger" icon="trash" block onClick={() => void removeItem()}>
              Obriši artikl
            </Button>
          </section>
        )}

        <div className={styles.saveBar}>
          <Button type="submit" block disabled={save.isPending || processing}>
            {save.isPending ? 'Spremam…' : itemId ? 'Spremi promjene' : 'Spremi artikl'}
          </Button>
        </div>
      </form>
    </Page>
  );
}
