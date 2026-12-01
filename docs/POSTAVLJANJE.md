# Postavljanje: Supabase, GitHub Pages, mobitel

Redoslijed: **1) Supabase → 2) lokalno → 3) GitHub Pages → 4) mobitel**.
Aplikacija radi i bez koraka 1 (demo način), pa možeš odmah preskočiti na 3.

## 1. Supabase (baza, prijava, slike)

1. Na [supabase.com](https://supabase.com) napravi račun i **New project**
   (regija: *Central EU (Frankfurt)* zbog GDPR-a). Zapamti lozinku baze.
2. **SQL Editor → New query**: zalijepi cijeli sadržaj
   `supabase/migrations/20260101000000_init.sql` → **Run**. (Stvara tablice, sigurnosna
   pravila i privatni "bucket" za slike.)
3. **SQL Editor → New query**: isto za `supabase/migrations/20260102000000_grants.sql` → **Run**.
   (Daje prijavljenim korisnicima ovlasti nad tablicama; Supabase ih novim tablicama više ne daje sam.
   Bez ovog koraka prijava radi, ali svaki ekran s podacima javlja "permission denied for table …".)
4. **Project Settings → API**: kopiraj *Project URL* i *publishable* ključ (`sb_publishable_…`, ili stariji *anon public*).
   (Ključ `service_role` / `sb_secret_…` **nikad** ne stavljaj u aplikaciju.)
5. **Authentication → Providers → Email**: za MVP isključi *Confirm email*
   (inače svaki novi korisnik mora kliknuti poveznicu u e-pošti, a ugrađeno slanje e-pošte je jako ograničeno).
6. Lokalno: kopiraj `.env.example` u `.env.local` i upiši vrijednosti:
   ```
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJ...
   ```
   Pokreni `npm run dev` — pojavit će se ekran za prijavu/registraciju umjesto demo načina.

> Besplatni Supabase projekt se **pauzira nakon tjedan dana bez aktivnosti** (podaci ostaju;
> u nadzornoj ploči ga ponovno pokreneš). Besplatno: 500 MB baze, 1 GB slika, 50 000 korisnika.

## 2. GitHub repozitorij

1. Na github.com napravi prazan repozitorij (npr. `pametni-ormar`).
   **Za GitHub Pages na besplatnom računu repozitorij mora biti javan** (kod će biti javan;
   tajni ključevi nisu u kodu, a anon ključ je javan po dizajnu).
2. Lokalno (u mapi projekta):
   ```powershell
   git remote add origin https://github.com/<korisnik>/pametni-ormar.git
   git push -u origin main
   ```

## 3. GitHub Pages

1. Repo → **Settings → Pages → Build and deployment → Source: GitHub Actions**.
2. Repo → **Settings → Secrets and variables → Actions → Variables → New repository variable**:
   `VITE_SUPABASE_URL` i `VITE_SUPABASE_ANON_KEY` (isti kao u `.env.local`).
   Bez njih se objavljuje demo način.
3. Svaki `git push` na `main` pokreće `.github/workflows/deploy.yml` (lint, tipovi, testovi, build, objava).
   Adresa: `https://<korisnik>.github.io/pametni-ormar/`.
4. Supabase → **Authentication → URL Configuration**: *Site URL* = adresa iz prethodnog koraka
   (i dodaj je u *Redirect URLs*).

## 4. Mobitel

- Otvori adresu s GitHub Pages u Chromeu (Android) ili Safariju (iPhone).
- **Instalacija:** Android: izbornik → *Install app / Add to Home screen*. iPhone: *Dijeli → Add to Home Screen*.
- Kamera i instalacija traže **HTTPS** — zato je GitHub Pages najlakši put za test na mobitelu.
  (`npm run dev:lan` otvara aplikaciju na lokalnoj mreži preko HTTP-a: izgled možeš provjeriti,
  ali kamera i instalacija na većini mobitela neće raditi.)
- Prvo uklanjanje pozadine preuzima ML model (~44 MB); kasnije radi iz keša preglednika.
- iPhone: obavijesti rade samo za aplikaciju dodanu na početni zaslon (iOS 16.4+); brisanje ikone briše lokalne podatke.

## Česti problemi

| Simptom | Uzrok / rješenje |
|---|---|
| Bijela stranica na Pages | `VITE_BASE` nije `/<ime-repozitorija>/` (workflow ga postavlja sam; provjeri ime repozitorija) |
| "Invalid login credentials" | pogrešna lozinka ili račun nije napravljen (koristi *Registriraj se*) |
| "permission denied for table …" nakon prijave | nije pokrenuta `20260102000000_grants.sql` (korak 1.3): tablicama treba izričit GRANT za ulogu `authenticated` |
| Slike se ne spremaju | nije pokrenuta SQL migracija (nedostaje bucket `photos`) |
| Nakon tjedan dana greške baze | Supabase projekt je pauziran — pokreni ga u nadzornoj ploči |
