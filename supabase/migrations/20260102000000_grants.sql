-- Pametni ormar — ovlasti (GRANT) za Supabase Data API.
--
-- Zašto postoji: Supabase novim tablicama u shemi `public` više NE daje automatski ovlasti
-- ulogama `anon` i `authenticated` (vidi "tables not exposed to Data API automatically" u
-- Supabase changelogu). Bez ovoga prijava radi, ali svaki upit nad tablicama završi s
-- "permission denied for table …" (npr. ekran Profil, Ormar, Danas).
--
-- Kako je podijeljena odgovornost:
--  * GRANT (ova datoteka) kaže smije li uloga uopće posegnuti za tablicom.
--  * Row Level Security (init migracija) kaže KOJE retke smije vidjeti i mijenjati: samo svoje.
--  Treba oboje.
--
-- Kako pokrenuti: SQL Editor -> New query -> zalijepi cijelu datoteku -> Run
-- (nakon 20260101000000_init.sql). Sigurno je pokrenuti i više puta.

grant usage on schema public to authenticated;

grant select, insert, update, delete on table public.profiles to authenticated;
grant select, insert, update, delete on table public.items to authenticated;
grant select, insert, update, delete on table public.wears to authenticated;
grant select, insert, update, delete on table public.wear_items to authenticated;

-- Ulozi `anon` (neprijavljeni posjetitelj) namjerno se ne daje ništa: aplikacija traži prijavu,
-- a javni (anon) ključ je vidljiv svakome tko otvori stranicu.
--
-- Nova tablica u budućnosti = nova migracija s `create table`, RLS pravilima i istim GRANT-om.
