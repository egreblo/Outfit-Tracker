# Pametni ormar

Aplikacija koja prati što stvarno nosiš, pomaže da nosiš više onoga što imaš i
pokazuje što je vrijeme pustiti. PWA (web aplikacija koja se instalira na mobitel),
izgrađena da bude **jednostavna za mijenjanje**: svaki sloj ima jednu zadaću i
granice među slojevima čuva `npm run lint`.

Dizajn ekrana: [Claude Design platno](https://claude.ai/artifact/JWdekDf24QjMDCsWap4JBd)

## Pokretanje

```powershell
npm install
npm run dev          # http://localhost:5173
```

Bez ikakvog podešavanja aplikacija radi u **DEMO načinu**: podaci (ormar od 15 komada i
50 dana nošenja) žive u pregledniku, nema prijave. Prognoza je prava (Open-Meteo).
Za pravi račun i bazu podesi Supabase — vidi [docs/POSTAVLJANJE.md](docs/POSTAVLJANJE.md).

| Naredba | Što radi |
|---|---|
| `npm run dev` | razvojni poslužitelj |
| `npm test` | testovi (`npm run test:watch` za praćenje) |
| `npm run lint` | ESLint **i provjera slojeva** |
| `npm run typecheck` | TypeScript provjera |
| `npm run build` | produkcijski build u `dist/` |
| `npm run icons` | iz `public/icon.svg` generira PWA ikone |
| `npm run kind-embeddings` | ponovno izračuna otiske opisa vrsta za procjenu sa slike (nakon izmjene `kindModel.ts`) |

## Kako je poslagano

```
src/
  domain/     čista logika + sučelja (portovi). Bez Reacta, baze i mreže.
  data/       adapteri za pohranu: Supabase i lokalna baza (demo)
  services/   adapteri za vanjske usluge: prognoza (Open-Meteo), ML u pregledniku
  queries/    React Query kuke: spajaju portove i domenu za ekrane
  ui/         dizajn sustav: gumbi, oznake, silueta… (bez poslovne logike)
  features/   ekrani (Danas, Ormar, Artikl, Dodaj/čarobnjak, Profil, Generator, Zaboravljeno…)
  app/        korijen: sastavljanje (container.ts), rute (App.tsx), prijava
  i18n/       hrvatski nazivi pojmova (vrste odjeće, boje…)
supabase/migrations/   SQL shema baze (+ Row Level Security)
docs/                  ARHITEKTURA.md, POSTAVLJANJE.md
```

**Počni od [docs/ARHITEKTURA.md](docs/ARHITEKTURA.md)**: objašnjava slojeve, tok podataka
i daje recepte "kako dodati…" (novu vrstu odjeće, novi ekran, novo polje na artiklu…).

## Što je gotovo, a što nije

Gotovo: ormar (popis, filteri, dodavanje/uređivanje, arhiva), brzi unos komada (kamera,
uklanjanje pozadine, prepoznavanje boje i koraci čarobnjaka; ML u pregledniku), **skupni unos**
(više slika iz galerije odjednom: svima se uklanja pozadina i procjenjuje vrsta, a podaci se
upisuju slika po sliku uz pokazatelj koliko ih je ostalo), **pregled slike preko cijelog ekrana** i
**ručno brisanje pozadine prstom** (gumica promjenjive veličine, zumiranje, poništi; uređena slika
zamjenjuje staru), promjena boje komada pri unosu, naslovnica
s prognozom i siluetom "obučenom" u zadnji outfit, bilježenje outfita ručno ili **slikom**
(prepoznavanje odjeće u pregledniku, ekrani Potvrda i Zamijeni, točnost se mjeri na uređaju),
generator outfita, zaboravljeni komadi s eskalacijom, profil (statistika, spol, proporcije
siluete), prijava preko Supabasea, PWA, objava na GitHub Pages.

Još nije: procjena vrste kod slikanja jednog komada (zasad je ima samo skupni unos; ondje se vrsta
bira ručno), prigode u generatoru, obavijesti, izvoz/uvoz sigurnosne kopije. Skupni unos se ne pamti
između posjeta: ako se ekran napusti, neobrađene slike treba ponovno odabrati. Prepoznavanje outfita
zasad uspoređuje samo boje;
koliko je to dovoljno pokazuje test na stvarnom ormaru (vidi docs/ARHITEKTURA.md).

## Licence i uvjeti

- Prognoza: [Open-Meteo](https://open-meteo.com/) — besplatno za nekomercijalnu upotrebu (CC BY 4.0).
- Uklanjanje pozadine: model `briaai/RMBG-1.4` je za **nekomercijalnu** upotrebu. Za komercijalni
  proizvod zamijeni model (jedna konstanta u `src/services/vision/backgroundRemoval.worker.ts`).
- Prepoznavanje odjeće: model `Xenova/segformer_b2_clothes` (konverzija modela
  `mattmdjaga/segformer_b2_clothes`, treniran na skupu za parsiranje ljudi) ima licencu označenu
  kao "other"; smatraj ga istraživačkim/nekomercijalnim. Zamjena: `MODEL_ID` u
  `src/services/vision/garmentDetection.worker.ts`.
- Procjena vrste komada sa slike: model `Xenova/mobileclip_s0` (konverzija Appleovog MobileCLIP-a) ima
  licencu označenu kao "other"; smatraj ga istraživačkim/nekomercijalnim. Zamjena: `KIND_MODEL_ID` u
  `src/services/vision/kindModel.ts`, a zatim `npm run kind-embeddings`.
