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
| `features` | Ekrani | `ui`, `queries`, `domain`, `i18n`, `lib` |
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

1. `features/artikl/ArtiklForm.tsx` vodi nacrt (`draft.ts`, čista logika) i zove `useSaveItem()`.
2. `queries/wardrobe.ts` → `useSaveItem` sprema sliku (`images.put`) pa predmet (`items.create`)
   preko **portova** i osvježava keš.
3. Port implementira `data/supabase/repositories.ts` (ili `data/local/…`), a stupce baze zna samo
   `data/supabase/mappers.ts`.
4. Ekrani opet čitaju `useWardrobe()` — statistiku računa `domain/stats.ts`.

Slika komada: `services/vision` (ML u Web Workeru) uklanja pozadinu i određuje boju prije spremanja.
Ako ML ne uspije, sprema se izvorna slika — spremanje nikad ne pada zbog ML-a.

## Recepti: "kako dodati…"

**Novu vrstu odjeće (npr. "pregača")**
1. `domain/vocabulary.ts`: dodaj u `GARMENT_KINDS` (i u `STYLE_VARIANTS` ako ima novi oblik).
2. `domain/catalog.ts`: unos u `KIND_INFO` (zona, sloj, temperature).
3. `i18n/hr.ts`: hrvatski naziv (TypeScript ne da dalje dok ga ne dodaš).
4. `ui/GarmentIcon.tsx`: ikona; `ui/silhouette/garments.ts`: oblik na silueti.
5. `features/artikl/ArtiklForm.tsx`: dodaj vrstu u neku kategoriju (`CATEGORIES`).

**Novi ekran**
1. `features/<ime>/<Ime>Page.tsx` (+ `.module.css`). Podatke uzmi iz `@/queries`.
2. Ruta u `app/App.tsx`; ako treba karticu u donjoj navigaciji, unos u `app/Shell.tsx`.

**Novo polje na artiklu (npr. "mjesto kupnje")**
1. `domain/types.ts`: polje u `Item` (i u `NewItem`).
2. `supabase/migrations/`: nova migracija `alter table public.items add column …` (ne mijenjaj staru).
3. `data/supabase/mappers.ts`: dodaj stupac u `ItemRow`, `itemFromRow`, `itemToRow`.
4. `data/local/seed.ts` i `domain/testing.ts`: zadana vrijednost.
5. `features/artikl/draft.ts` + `ArtiklForm.tsx`: polje u formi.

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
- Ekrani se zasad provjeravaju ručno; kad dođe vrijeme, dodaj Playwright.

## Odluke koje vrijedi znati

- **HashRouter** (`#/ormar`): radi na GitHub Pages bez posebne podrške poslužitelja.
- **Supabase PKCE** tok prijave: poveznice iz e-pošte vraćaju `?code=…`, a ne `#…`, pa se ne sudaraju s HashRouterom.
- **Datumi** su tekst `"YYYY-MM-DD"` (lokalni dan), a "danas" se funkcijama domene uvijek prosljeđuje — zato su deterministične.
- **Cijene** su cijeli brojevi u centima (nema grešaka zaokruživanja).
- **Statistika se ne sprema** u bazu: računa se iz predmeta i nošenja (jedan izvor istine).
