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

Gotovo: ormar (popis, filteri, dodavanje/uređivanje, arhiva), slika komada s uklanjanjem
pozadine i prepoznavanjem boje (ML u pregledniku), naslovnica s prognozom i siluetom
"obučenom" u zadnji outfit, ručno bilježenje outfita, generator outfita, zaboravljeni
komadi s eskalacijom, profil (statistika, spol, proporcije siluete), prijava preko
Supabasea, PWA, objava na GitHub Pages.

Još nije: prepoznavanje outfita sa selfija (planirano kao zadnje, nakon testa na ~20 komada),
čarobnjak za unos podataka nakon snimanja (varijanta B s dizajna), Potvrda/Zamijeni outfita,
obavijesti, izvoz/uvoz sigurnosne kopije.

## Licence i uvjeti

- Prognoza: [Open-Meteo](https://open-meteo.com/) — besplatno za nekomercijalnu upotrebu (CC BY 4.0).
- Uklanjanje pozadine: model `briaai/RMBG-1.4` je za **nekomercijalnu** upotrebu. Za komercijalni
  proizvod zamijeni model (jedna konstanta u `src/services/vision/backgroundRemoval.worker.ts`).
