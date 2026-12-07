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
Čarobnjak ima i skupnu inačicu (više slika iz galerije odjednom), vidi dolje.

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

### Skupni unos: više slika iz galerije odjednom (`features/snimanje/`)

Nije poseban ekran nego proširenje `/dodaj`: "Iz galerije" dopušta odabir više slika. Jedna slika ide
običnim tokom, dvije ili više preuzima `BatchFlow`.

```
SnimanjePage      useBatch() + odluka: jedna slika → običan tok, više slika → BatchFlow
  BatchFlow       faze skupnog unosa i radnje (spremi, preskoči, prekini), koristi isti DetailsWizard
    BatchReview   pregled odabranih slika: sličice, uklanjanje, "Dodaj još", "Obradi slike (N)"
    BatchDone     sažetak: koliko je spremljeno, a koliko preskočeno
  useBatch.ts     React + modeli: sličice, redoslijed obrade, otkazivanje, oslobađanje privremenih adresa
  batch.ts        ČISTO stanje: slike, njihov status, napredak, tekst brojača (+ test)
```

1. **Pregled** (`stage: 'review'`): odabrane slike se vide kao sličice (`vision.thumbnail`, izrađuju se jedna
   po jedna da se ne troši memorija). Slike se mogu ukloniti ili dodati još.
2. **"Obradi slike"** pokreće obradu u pozadini, **jednu po jednu**: `removeBackground` → `dominantColor` →
   `guessKinds`. Korisnik ne čeka kraj: čim je prva slika obrađena otvara se čarobnjak, a ostale se obrađuju
   dok se upisuju podaci. Ako korisnik stigne obradu, vidi `ProcessingView` s tipkom "Preskoči ovu sliku".
3. **Unos podataka** (`stage: 'working'`): isti `DetailsWizard`, ali s `batch` propom: u zaglavlju je "Preskoči"
   (umjesto "Slikaj ponovno"), u sažetku "Spremi odmah" (komad se može spremiti u bilo kojem koraku), a zadnja
   tipka je "Spremi i sljedeći" ("Spremi i završi" na zadnjoj slici). U prvom koraku je vrsta već odabrana prema
   procjeni, a uz nju su još dvije moguće vrste (`suggestedKinds`).
4. **Pokazatelj:** gornja traka (`TopBar`) umjesto dnevnog cilja prikazuje "Komad 3 od 12 · još 9", traku
   napretka (riješeno / ukupno) i, dok obrada traje, "Obrada slika: 5 od 12" (`batchProgress`, `formatBatchCounter`).
5. **Gotovo** (`stage: 'done'`): sažetak ("7 spremljeno", "2 preskočeno"), "Pogledaj ormar" i "Dodaj još".

Faza je izvedena iz stanja (`batchStage`), a stanje je čista funkcija `batch.ts` nad popisom slika, od kojih
svaka ima `status` (`queued → processing → ready | failed`) i `outcome` (`saved | skipped`). Istina o stanju je u
`useBatch` (ref + React stanje kao kopija za crtanje), pa asinkrona petlja uvijek vidi najnovije stanje.
Prekid (✕, "Gotovo" ili odlazak s ekrana) povećava `epoch`, pa rezultati obrade koja je još u tijeku nestaju
bez traga; privremene adrese slika (`URL.createObjectURL`) oslobađaju se pri prekidu i odlasku s ekrana.

**Ograničenja:** skupni unos živi samo u memoriji. Spremljeni komadi ostaju spremljeni, ali ako se ekran
napusti, neobrađene slike treba ponovno odabrati (✕ i "Gotovo" traže potvrdu dok ih ima, a tipka "natrag"
preglednika ne traži). Pri prvom korištenju se
preuzimaju dva modela (uklanjanje pozadine ~44 MB, procjena vrste ~43 MB), pa je bolje biti na Wi-Fi mreži.
Obrada je jedna slika po jedna (na mobitelu nekoliko sekundi po slici).

### Procjena vrste sa slike (`services/vision/` + `domain/kindGuess.ts`)

Metoda je "zero-shot" s modelom MobileCLIP-S0: model slici pridruži otisak (vektor brojeva), a isto je
unaprijed učinjeno s opisima svake vrste ("a pair of jeans", "a knitted sweater"…). Vrsta čiji se opis
najbolje slaže sa slikom je procjena.

```
services/vision/kindModel.ts          JEDINO mjesto koje određuje što se modelu pita: model, prefiks, opisi po vrsti
scripts/kindEmbeddings.mjs            (npm run kind-embeddings) izračuna otiske opisa → kindEmbeddings.json
services/vision/kindEmbeddings.json   otisci opisa; aplikacija ih samo čita (nije potreban tekstualni model u pregledniku)
services/vision/kindGuess.worker.ts   model za slike (~43 MB) u Web Workeru → otisak slike
services/vision/zeroShot.ts           ČISTO: sličnost slike i opisa (najbolji opis po vrsti)
domain/kindGuess.ts                   ČISTO: sličnosti → vjerojatnosti (softmax) → prve tri vrste
```

- Slika se prije modela stavlja na kvadratnu sivu podlogu (`flattenOnSquare`), da prozirna pozadina izrezanog
  komada ne utječe na rezultat, a komad se ne reže.
- Vjerojatnosti su preoptimistične, pa **nema praga pouzdanosti**: uvijek je odabrana najvjerojatnija vrsta,
  a nude se prve tri (`GUESS_COUNT`). Pogreške su uglavnom unutar iste skupine (majica ↔ košulja, jakna ↔ kaput).
- Probni rezultat na 120 malih fotografija proizvoda iz javnog skupa: prva vrsta točna u ~85 % slučajeva,
  među prve tri u ~97 %. Na stvarnim fotografijama komada iz ormara točnost može biti drukčija.
- **Model mora raditi u punoj preciznosti (`dtype: 'fp32'`):** kvantizirana (q8) inačica daje besmislene otiske
  (točnost na razini slučajnog pogađanja).
- `kindEmbeddings.test.ts` pada ako se opisi ili model u `kindModel.ts` izmijene, a `npm run kind-embeddings` nije
  ponovno pokrenut (otisci nose "otisak prstiju" opisa).
- `VisionService.guessKinds` nikad ne baca grešku: ako procjena ne uspije, vraća prazan popis i vrsta se bira ručno.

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

### Pregled slike i ručno brisanje pozadine (`ui/PhotoViewer`, `ui/ImageEraser`, `lib/eraser.ts`)

Dodir na sliku komada (u formi artikla i u čarobnjaku, i u skupnom unosu) otvara je preko cijelog ekrana, a odande
se može ručno obrisati ostatak pozadine prstom. Nema novog ekrana ni rute: sve je jedna komponenta koja se
omota oko sličice.

```
PhotoViewer     ui/    gumb-sličica + pregled preko cijelog ekrana (portal); "Uredi sliku" otvara gumicu
ImageEraser     ui/    cijeli uređivač: canvas, gumica, veličina, poništi, zumiranje, spremanje
useOverlay      ui/    zajedničko za preglede: Escape, zaključan klizač pozadine, fokus
eraser.ts       lib/   ČISTA geometrija i crtanje poteza (bez React-a i DOM-a, + test)
```

`PhotoViewer` ne zna ništa o spremanju: dobije `onEdit(blob)`, pričeka ga i zatvori se. Tko ga koristi, odlučuje
što znači "slika je uređena":

| Mjesto | Što radi `onEdit` |
|---|---|
| Čarobnjak (`SnimanjePage.handlePhotoEdited`) | zamijeni sliku snimke i vrati novu prepoznatu boju; čarobnjak se **ne** ponovno stvara pa unos ostaje gdje je bio (`Shot.id` je stabilan ključ) |
| Skupni unos (`useBatch.editPhoto`) | isto, ali za sliku trenutnog komada; vodi se kao uklonjena pozadina |
| Forma artikla, **spremljeni** artikl | odmah sprema novu sliku (`useSaveItem`) i briše staru; ostale nespremljene izmjene u formi ostaju |
| Forma artikla, **nova** slika | samo zamijeni sliku koja se sprema s artiklom |

**Kako gumica radi.** Izvorna slika ostaje u memoriji kao `ImageBitmap`, a svaki potez je zapis
`{ veličina, točke }` (veličina u pikselima *slike*, ne zaslona). Crtanje je `destination-out` (briše piksele), a
**poništi** samo izbaci zadnji potez i iznova nacrta sliku s preostalima. Zato nema ograničenja broja poništavanja
i nikad se ne troši memorija na kopije slike. Veličina gumice se bira na zaslonu (kružić ostaje iste veličine pri
zumiranju), a `brushSizeInImage` je preračuna u piksele slike. Dva prsta zumiraju i pomiču (`pinch`), drugi prst
prekida potez koji je upravo počeo; kotačić miša zumira na računalu. Pri spremanju se prozirni rubovi odrežu
(`visibleBounds` + `padBounds`) i slika ide kao WebP (`image/webp`, kvaliteta 0.9). Spremljena slika dobije novi ključ
(`<uuid>.webp`), a `useSaveItem` briše staru, pa u pohrani ne ostaju "siročad".

Sve se događa u pregledniku (canvas), bez ML-a i bez poslužitelja, pa je besplatno i radi bez mreže.

### Rubovi ekrana na mobitelu (`ui/base.css`, `ui/Page.module.css`, `ui/TabBar.module.css`)

PWA se prikazuje ispod/iznad "ureza" i trake sustava, pa se pazi na tri stvari (sve su standardne CSS/HTML mogućnosti,
bez posebnog koda za uređaj):

- **Pozadina iza sadržaja.** `html` ima izričitu pozadinu (`--canvas`, u `base.css`; na širokom ekranu ju mijenja
  `app/app.css`). Pri "povlačenju preko ruba" (iOS) vidi se pozadina `html`-a, a ne `body`-ja, pa bi inače bila bijela.
  `color-scheme: light` (CSS i `<meta name="color-scheme">`) sprječava da preglednik sam potamni formu.
- **Traka sustava na vrhu.** `viewport-fit=cover` u `index.html` pušta sadržaj ispod trake, pa `Page` dodaje
  `env(safe-area-inset-top)` gornjem razmaku i crta neprozirni pokrivač iste visine (`.page::before`), da se sadržaj
  koji klizi ne vidi kroz traku sata. Boja trake je `theme-color` (`index.html` i `manifest` u `vite.config.ts`,
  oba krem); ekrani s tamnom pozadinom (kamera) je privremeno mijenjaju kukom `lib/useThemeColor.ts`.
- **Donja navigacija.** `TabBar` ima malen razmak (`4px 8px max(8px, env(safe-area-inset-bottom))`) i tipke od 48px.
  Visina trake je u `--tabbar-height` (`base.css`), a `Page` je koristi za donji razmak sadržaja. Mijenjaš li
  razmak ili visinu tipki, promijeni i tu varijablu.

Ovo se ne može provjeriti u računalnom pregledniku (ondje je `env(safe-area-inset-*)` nula), nego na stvarnom
uređaju.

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

**Omogućiti povećanje i uređivanje slike na novom mjestu**
1. Omotaj sličicu: `<PhotoViewer className={…} src={url} alt="…" onEdit={handleEdit}><img src={url} alt="" /></PhotoViewer>`
   (`ui/PhotoViewer.tsx`). Bez `onEdit` slika se samo povećava, a "Uredi sliku" se ne nudi.
2. `handleEdit(blob)` zamijeni sliku onako kako to to mjesto već zna (stanje ekrana ili `useSaveItem`). Ako baci
   grešku, prikaže se u uređivaču i on ostaje otvoren. Primjeri: `ArtiklForm.handlePhotoEdited`, `SnimanjePage.handlePhotoEdited`.
3. `className` neka daje samo veličinu, zaobljenost i pozadinu sličice: gumb unutra ta svojstva ne postavlja, pa se
   klase ne tuku (redoslijed CSS modula nije zajamčen).

**Podesiti gumicu ili spremanje uređene slike**
- Najmanja, najveća i početna veličina gumice: `BRUSH` u `lib/eraser.ts`; najveće zumiranje: `MAX_SCALE`.
- Najveća stranica slike u uređivaču (štedi memoriju na mobitelu): `MAX_WORKING_SIDE`.
- Odrezivanje prozirnog ruba pri spremanju: `VISIBLE_ALPHA` (što se smatra prozirnim) i `TRIM_PADDING` (rub oko komada).
- Format i kvaliteta spremljene slike: `toBlob(…, 'image/webp', 0.9)` u `ui/ImageEraser.tsx`. Tekstovi uređivača su ondje.
- Geometrija (zumiranje, preračunavanje dodira u piksele slike) je čista i ima test: `lib/eraser.test.ts`.

**Polja u dva stupca** (npr. datum kupnje + trgovina): koristi `FieldRow` iz `ui/Field.tsx`, ne vlastiti
`grid-template-columns`. Polje za datum na iOS-u zna ignorirati zadanu širinu i izlaziti iz stupca pa se preklapa sa
susjednim poljem (tako je bilo kod "Datum kupnje" i "Trgovina"); `FieldRow` zato složi polja jedno ispod drugog kad nema
dovoljno mjesta, a `Field` ujednači izgled polja (`appearance: none`, `min-width: 0`).

**Promijeniti boje koje se nude pri odabiru boje**
1. `domain/vocabulary.ts`: `COLOR_NAMES`; `domain/colors.ts`: `PALETTE` (heks vrijednost); `i18n/hr.ts`: `colorLabel`
   (TypeScript ne da dalje dok nešto nedostaje).
2. `ui/ColorPicker.tsx` sam prikaže sve boje, i u formi artikla i u čarobnjaku (ondje s nazivima, `showNames`), pa se
   UI ne dira. Promjena boje u nacrtu ide kroz `withColor` u `features/shared/itemDraft.ts` (postavi oznaku i nijansu),
   a predloženi naziv komada (`suggestName`, npr. "Kapa (crvena)") uvijek slijedi boju.

**Podesiti ili zamijeniti prepoznavanje outfita**
- Osjetljivost ("siguran" prijedlog, kazne za sporedne boje, najmanja površina dijela): konstante na vrhu `domain/recognition.ts` (+ testovi).
- Drugi model: `MODEL_ID` i `LABEL_TO_PART` (što model zove pojedini dio) u `services/vision/garmentDetection.worker.ts`.
- Novi dio odjeće (npr. torba): `GARMENT_PARTS` i `PART_ACCEPTS` u domeni, `partLabel`/`partQuestion` u `i18n/hr.ts`
  (TypeScript ne da dalje dok ih ne dodaš) i oznaka u `LABEL_TO_PART`.

**Podesiti procjenu vrste sa slike ili skupni unos**
- Opisi vrsta i prefiks upita: `KIND_DESCRIPTIONS` i `KIND_PROMPT_PREFIX` u `services/vision/kindModel.ts`, zatim
  `npm run kind-embeddings` (jednom preuzme tekstualni model, ~160 MB, i prepiše `kindEmbeddings.json`).
- Nova vrsta odjeće: uz postojeći recept dodaj opise u `KIND_DESCRIPTIONS` (TypeScript ne da dalje dok ih ne
  dodaš) i pokreni `npm run kind-embeddings`.
- Drugi model: `KIND_MODEL_ID` u `kindModel.ts` pa ponovno `npm run kind-embeddings`. Provjeri `dtype` u
  `kindGuess.worker.ts` (kvantizirane inačice znaju dati loše otiske) i licencu modela.
- Koliko se vrsta nudi: `GUESS_COUNT` u `domain/kindGuess.ts` (+ test). Veličina sličica u pregledu:
  `THUMBNAIL_SIDE` u `useBatch.ts`.
- Što se događa sa slikom u skupnom unosu (redoslijed koraka obrade): `processEntry` u `useBatch.ts`;
  pravila stanja (status, napredak, tekst brojača): `batch.ts`.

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
- `features/**/*.test.ts` — čista logika ekrana (nacrt predmeta, koraci čarobnjaka, stanje skupnog unosa), `lib/*.test.ts` — formatiranje, geometrija kamere i gumice za brisanje pozadine (`eraser.test.ts`).
- `domain/kindGuess.test.ts`, `services/vision/zeroShot.test.ts`, `services/vision/kindEmbeddings.test.ts` — procjena vrste
  (matematika i provjera da su otisci opisa ažurni). Sam model se ne testira automatski, nego u pregledniku.
- Ekrani se zasad provjeravaju ručno; kad dođe vrijeme, dodaj Playwright.

## Odluke koje vrijedi znati

- **HashRouter** (`#/ormar`): radi na GitHub Pages bez posebne podrške poslužitelja.
- **Supabase PKCE** tok prijave: poveznice iz e-pošte vraćaju `?code=…`, a ne `#…`, pa se ne sudaraju s HashRouterom.
- **Uklanjanje pozadine** koristi `AutoModel` + `AutoProcessor` (kao kartica modela RMBG-1.4), a ne
  `pipeline('background-removal')`: pipeline odbija taj model zbog neobičnog `model_type` u njegovom config.json.
- **Tri ML modela, tri workera** (`backgroundRemoval.worker.ts`, `garmentDetection.worker.ts`, `kindGuess.worker.ts`) s istim
  protokolom poruka; `workerClient.ts` je zajednički "klijent" koji ih lijeno pokreće. Modeli se preuzimaju pri prvom korištenju
  (~44 MB, ~28 MB odnosno ~43 MB) i pamte u pregledniku. Licence modela su u README-u.
- **Kamera uživo** traži https (ili localhost) i dopuštenje korisnika; ako nije dostupna, okidač otvara kameru uređaja (`<input capture>`).
- **Uređivanje slike je u pregledniku** (canvas, `lib/eraser.ts`): bez ML-a i bez poslužitelja. Uređena slika zamjenjuje staru
  (nova je WebP s novim ključem, stara se briše), a izvornik se ne čuva — poništiti se može samo dok je uređivač otvoren.
- **Datumi** su tekst `"YYYY-MM-DD"` (lokalni dan), a "danas" se funkcijama domene uvijek prosljeđuje — zato su deterministične.
- **Cijene** su cijeli brojevi u centima (nema grešaka zaokruživanja).
- **Statistika se ne sprema** u bazu: računa se iz predmeta i nošenja (jedan izvor istine).
