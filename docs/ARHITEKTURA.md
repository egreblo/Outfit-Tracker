# Arhitektura

Cilj: kod koji se lako čita i lako mijenja. Zato je aplikacija podijeljena u
**slojeve**, a svaki sloj smije "znati" samo za slojeve ispod sebe.

## Slojevi i smjer ovisnosti

```
  app  ──►  features  ──►  queries  ──►  domain  ◄──  data
   │            │                          ▲   ▲        (Supabase, Dexie)
   │            ▼                          │   └────  services
   │           ui  ─────────────────────────┘          (prognoza, ML)
   └──────► (sastavlja sve: container.ts)
```

| Sloj | Zadaća | Smije uvoziti |
|---|---|---|
| `domain` | Tipovi, pravila i izračuni (statistika, generator, zaboravljeno, prognoza→potrebe) + **portovi** (sučelja prema vanjskom svijetu) | ništa osim sebe |
| `data` | Adapteri koji implementiraju portove za pohranu (Supabase, lokalna baza) | `domain` |
| `services` | Adapteri za vanjske usluge (Open-Meteo, ML modeli) | `domain` |
| `queries` | React Query kuke koje spajaju portove i domenu u podatke za ekrane | `domain` |
| `ui` | Dizajn sustav: komponente bez poslovne logike | `domain` (samo tipovi) |
| `features` | Ekrani (zajednički dijelovi: `features/shared`) | `ui`, `queries`, `domain`, `i18n`, `lib` |
| `lib` | Sitni pomoćnici bez poslovne logike: formatiranje (`format.ts`), kamera (`useCamera.ts` + čista geometrija u `camera.ts`) | `domain` (samo tipovi) |
| `app` | Sastavljanje: koje su implementacije u igri, rute | sve |

**Pravila se provjeravaju automatski** (`npm run lint`, vidi `eslint.config.js`): ako npr. ekran
pokuša uvesti `@supabase/supabase-js` ili datoteku iz `src/data`, lint javlja grešku.

### Zašto portovi?

`src/domain/ports.ts` definira sučelja (`ItemRepository`, `WeatherProvider`, `VisionService`…).
Ekrani i logika znaju samo za njih. Stvarne implementacije ukopčava `src/app/container.ts`:

- Supabase podešen → `data/supabase` (prava baza)
- inače → `data/local` (demo, lokalno u pregledniku)

Zamjena usluge (npr. druga prognoza) = novi adapter + jedna linija u `container.ts`. Ništa drugo se ne dira.

## Tok podataka: dodavanje artikla

1. Dva ulaza, isti nacrt: cijela forma `features/artikl/ArtiklForm.tsx` i brzi čarobnjak
   `features/snimanje/` (kamera → obrada slike → koraci). Oba vode nacrt iz
   `features/shared/itemDraft.ts` (čista logika) i zovu `useSaveItem()`.
2. `queries/wardrobe.ts` → `useSaveItem` sprema sliku (`images.put`) pa predmet (`items.create`)
   preko **portova** i osvježava keš.
3. Port implementira `data/supabase/repositories.ts` (ili `data/local/…`), a stupce baze zna samo
   `data/supabase/mappers.ts`.
4. Ekrani opet čitaju `useWardrobe()` — statistiku računa `domain/stats.ts`.

Slika komada: `services/vision` (ML u Web Workeru) uklanja pozadinu i određuje boju prije spremanja.
Ako ML ne uspije, sprema se izvorna slika — spremanje nikad ne pada zbog ML-a.

### Čarobnjak za unos (`features/snimanje/`)

```
SnimanjePage      stanje i tok: kamera → obrada → čarobnjak → spremanje → opet kamera
  TopBar          ✕, brojač "7 od 10 danas" (domain/suggestions.ts: addedOnDay), "Gotovo"
  CameraView      kamera uživo (lib/useCamera.ts) ili kamera uređaja / galerija kao zamjena
  ProcessingView  prikaz dok traje uklanjanje pozadine
  DetailsWizard   nacrt + koraci; Stepper, WizardSteps (po jedna komponenta za svaki korak)
  wizard.ts       ČISTA logika: koji koraci postoje, zadane vrijednosti, sažetak "Do sada" (+ test)
```

Faza (kamera / obrada / čarobnjak) se izvodi iz stanja (`captured`, `shot`), nema posebnog "stroja stanja".
Kamera se pokreće samo dok je `CameraView` prikazan, pa se gasi sama pri prelasku na čarobnjak.

### Prepoznavanje outfita sa slike (`features/outfit/`)

```
OutfitPage          tok: slikanje → obrada → potvrda (→ zamjena) → spremanje nošenja
  CaptureView       "Slikaj" (kamera uređaja) ili "Iz galerije"
  ProcessingView    prikaz dok model radi (pri prvom korištenju i preuzimanje modela)
  ConfirmView       "Je li ovo točno?": prepoznati komadi, potvrda ili zamjena
  SwapView          "Zamijeni komad": najsličniji iz ormara, pretraga, cijeli ormar
  outfit.ts         ČISTA logika redaka (odabir, uklanjanje, ručno dodavanje) i bodovanje točnosti (+ test)
  recognitionLog.ts dnevnik točnosti na ovom uređaju (localStorage)
```

1. `vision.detectGarments(slika)` (port `VisionService`; adapter `services/vision/garmentDetection.worker.ts`).
   Model SegFormer razvrsta piksele (gornji dio, hlače, obuća…), a za svaki dio vraća površinu,
   dominantne boje i izrezani isječak. Slika se prije analize smanji (`downscale`) i vraća se
   zajedno s rezultatom, pa je ista slika ona koja se prikazuje i (po želji) sprema.
2. `domain/recognition.ts` (čista logika) za svaki dio bira komade koji dolaze u obzir
   (`PART_ACCEPTS`) i slaže ih po sličnosti boje (`matchDistance`, u Labu s blažom težinom
   svjetline). Prijedlog je "siguran" ili traži potvrdu (`SURE_MAX_DISTANCE`, `SURE_MIN_MARGIN`).
3. Korisnik potvrđuje ili zamjenjuje komade, a `useLogWear` sprema nošenje (`source: 'photo'`).
   Slika se sprema samo ako je u profilu uključeno "Čuvaj slike outfita".

**Točnost se mjeri:** nakon svake potvrde zapiše se koliko je prijedloga bilo točno (prvi prijedlog /
među prva tri / dijelovi koje je trebalo dodati ručno), a Potvrda prikazuje zbroj ("dosad točno 8 od 11").
Za sad se uspoređuju samo boje, pa slični komadi (dvije crne majice) i slojevi (jakna preko majice)
traže potvrdu. Ako točnost nije dovoljna, sljedeći korak je usporedba izgleda (npr. vektori slika)
umjesto same boje — mijenja se samo `rankItems` u domeni.

## Recepti: "kako dodati…"

**Novu vrstu odjeće (npr. "pregača")**
1. `domain/vocabulary.ts`: dodaj u `GARMENT_KINDS` (i u `STYLE_VARIANTS` ako ima novi oblik).
2. `domain/catalog.ts`: unos u `KIND_INFO` (zona, sloj, temperature).
3. `i18n/hr.ts`: hrvatski naziv (TypeScript ne da dalje dok ga ne dodaš).
4. `ui/GarmentIcon.tsx`: ikona; `ui/silhouette/garments.ts`: oblik na silueti.
5. `domain/catalog.ts`: dodaj vrstu u neku kategoriju (`KINDS_BY_CATEGORY`) — `catalog.test.ts`
   javlja grešku ako vrsta ostane bez kategorije.

**Novi ekran**
1. `features/<ime>/<Ime>Page.tsx` (+ `.module.css`). Podatke uzmi iz `@/queries`.
2. Ruta u `app/App.tsx`; ako treba karticu u donjoj navigaciji, unos u `app/Shell.tsx`.

**Novo polje na artiklu (npr. "mjesto kupnje")**
1. `domain/types.ts`: polje u `Item` (i u `NewItem`).
2. `supabase/migrations/`: nova migracija `alter table public.items add column …` (ne mijenjaj staru).
3. `data/supabase/mappers.ts`: dodaj stupac u `ItemRow`, `itemFromRow`, `itemToRow`.
4. `data/local/seed.ts` i `domain/testing.ts`: zadana vrijednost.
5. `features/shared/itemDraft.ts` + `features/artikl/ArtiklForm.tsx`: polje u formi (a u čarobnjak
   ga dodaješ kao novi korak, vidi dolje).

**Nova tablica u bazi**
1. `supabase/migrations/`: nova migracija s `create table`, `enable row level security` i pravilom
   "samo vlastiti redci", **te** `grant select, insert, update, delete on table public.<ime> to authenticated;`
   (Supabase novim tablicama ne daje ovlasti sam; bez GRANT-a baza javlja "permission denied for table".)
2. Port u `domain/ports.ts`, adapter u `data/supabase/repositories.ts` (+ mapper u `mappers.ts`) i
   lokalna inačica u `data/local/` za demo način. Primjer testa s lažnim Supabase klijentom:
   `data/supabase/repositories.test.ts`.

**Novi korak u čarobnjaku za unos** (npr. "materijal")
1. `features/snimanje/wizard.ts`: dodaj korak u `WizardStep`, `STEP_LABELS` i `stepsFor()` (ondje se
   odlučuje za koje vrste vrijedi); po potrebi dodaj oznaku u `summaryChips()`; dopiši test.
2. `features/snimanje/WizardSteps.tsx`: komponenta koraka (dobiva vrijednosti i funkcije za promjenu).
3. `features/snimanje/DetailsWizard.tsx`: jedan red `{step === '…' && <…Step … />}`.

**Podesiti ili zamijeniti prepoznavanje outfita**
- Osjetljivost ("siguran" prijedlog, kazne za sporedne boje, najmanja površina dijela): konstante na vrhu `domain/recognition.ts` (+ testovi).
- Drugi model: `MODEL_ID` i `LABEL_TO_PART` (što model zove pojedini dio) u `services/vision/garmentDetection.worker.ts`.
- Novi dio odjeće (npr. torba): `GARMENT_PARTS` i `PART_ACCEPTS` u domeni, `partLabel`/`partQuestion` u `i18n/hr.ts`
  (TypeScript ne da dalje dok ih ne dodaš) i oznaka u `LABEL_TO_PART`.

**Novu vanjsku uslugu (npr. drugi API za prognozu)**
1. Sučelje u `domain/ports.ts` (ili postojeće).
2. Adapter u `services/<ime>/` + test s lažnim `fetch`-om (vidi `weather.test.ts`).
3. Ukopčaj u `app/container.ts`.

**Novo pravilo/izračun** (npr. drukčiji prag "zaboravljenog")
- Sve je u `domain/` kao čiste funkcije s testovima (`*.test.ts` uz svaku datoteku). Mijenjaš
  funkciju, a testovi ti javljaju što si slomio. Konstante (`FORGOTTEN_AFTER_DAYS`,
  `BAND_LIMITS`…) su na vrhu datoteka.

**Izgled** (boje, zaobljenost, fontovi): `ui/base.css` (tokeni). Svaka komponenta ima svoj
`*.module.css`. Silueta: `ui/silhouette/` (`garments.ts` = oblici, `geometry.ts` = proporcije).

## Gdje su tekstovi?

- Nazivi pojmova (vrste odjeće, boje, zone…): `i18n/hr.ts` — tipizirani tako da ništa ne može nedostajati.
- Tekstovi ekrana: u samim ekranima (`features/…`), da ih je lako naći uz kod koji ih prikazuje.
  Pravilo za tekstove: bez "mi" oblika ("odjeća se prepoznaje automatski", ne "prepoznajemo").

## Testovi

- `domain/*.test.ts` — logika (najvažniji testovi, brzi, bez preglednika).
- `data/local/repositories.test.ts` — lokalna baza (lažni IndexedDB).
- `data/supabase/mappers.test.ts`, `services/**/*.test.ts` — mapiranje i usluge.
- `features/**/*.test.ts` — čista logika ekrana (nacrt predmeta, koraci čarobnjaka), `lib/*.test.ts` — formatiranje i geometrija kamere.
- Ekrani se zasad provjeravaju ručno; kad dođe vrijeme, dodaj Playwright.

## Odluke koje vrijedi znati

- **HashRouter** (`#/ormar`): radi na GitHub Pages bez posebne podrške poslužitelja.
- **Supabase PKCE** tok prijave: poveznice iz e-pošte vraćaju `?code=…`, a ne `#…`, pa se ne sudaraju s HashRouterom.
- **Uklanjanje pozadine** koristi `AutoModel` + `AutoProcessor` (kao kartica modela RMBG-1.4), a ne
  `pipeline('background-removal')`: pipeline odbija taj model zbog neobičnog `model_type` u njegovom config.json.
- **Dva ML modela, dva workera** (`backgroundRemoval.worker.ts`, `garmentDetection.worker.ts`) s istim protokolom poruka;
  `workerClient.ts` je zajednički "klijent" koji ih lijeno pokreće. Modeli se preuzimaju pri prvom korištenju (~44 MB odnosno ~28 MB)
  i pamte u pregledniku. Licence modela su u README-u.
- **Kamera uživo** traži https (ili localhost) i dopuštenje korisnika; ako nije dostupna, okidač otvara kameru uređaja (`<input capture>`).
- **Datumi** su tekst `"YYYY-MM-DD"` (lokalni dan), a "danas" se funkcijama domene uvijek prosljeđuje — zato su deterministične.
- **Cijene** su cijeli brojevi u centima (nema grešaka zaokruživanja).
- **Statistika se ne sprema** u bazu: računa se iz predmeta i nošenja (jedan izvor istine).
