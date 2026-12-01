-- Pametni ormar — početna shema baze (Supabase / Postgres).
--
-- Kako pokrenuti: Supabase nadzorna ploča -> SQL Editor -> zalijepi cijelu
-- datoteku -> Run. (Ili: `supabase db push` ako koristiš Supabase CLI.)
--
-- Načela:
--  * Svaki redak ima user_id (default auth.uid()) pa ga aplikacija ne mora slati.
--  * Row Level Security je UKLJUČEN na svim tablicama: korisnik vidi samo svoje.
--  * Vrste odjeće, boje i sl. spremamo kao običan tekst (bez enum-a), da dodavanje
--    nove vrste u aplikaciji ne traži migraciju. Valjanost provjerava aplikacija.

-- ---------------------------------------------------------------------------
-- Pomoćna funkcija: automatski osvježava updated_at pri izmjeni retka
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Profil (jedan redak po korisniku)
-- ---------------------------------------------------------------------------
create table public.profiles (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  display_name text not null default '',
  gender text not null default 'female' check (gender in ('female', 'male')),
  height_cm integer check (height_cm is null or height_cm between 100 and 250),
  birth_date date,
  city text not null default 'Zagreb',
  latitude double precision,
  longitude double precision,
  -- -100 (kraće noge) … 0 (prosječno) … 100 (duže noge); utječe na izgled siluete
  leg_torso_ratio integer not null default 0 check (leg_torso_ratio between -100 and 100),
  reminder_time text,
  keep_outfit_photos boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Odjevni predmeti
-- ---------------------------------------------------------------------------
create table public.items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  kind text not null,
  zone text not null,
  layer text,
  style_variant text not null,
  color_name text not null,
  color_hex text not null,
  seasons text[] not null default '{}',
  temp_bands text[] not null default '{}',
  waterproof boolean not null default false,
  fit text,
  size text,
  brand text,
  material text,
  condition text not null default 'new' check (condition in ('new', 'used', 'gift')),
  price_cents integer check (price_cents is null or price_cents >= 0),
  purchased_on date,
  store text,
  notes text,
  -- ključ slike u Storage bucketu "photos" (putanja je <user_id>/<photo_key>)
  photo_key text,
  archived_at timestamptz,
  archive_reason text check (archive_reason is null or archive_reason in ('donated', 'sold', 'discarded', 'lost')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index items_user_active_idx on public.items (user_id) where archived_at is null;

-- ---------------------------------------------------------------------------
-- Nošenja: jedan redak = jedan dan/outfit; predmeti su u wear_items
-- ---------------------------------------------------------------------------
create table public.wears (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  worn_on date not null,
  source text not null default 'manual' check (source in ('photo', 'manual', 'generator')),
  photo_key text,
  created_at timestamptz not null default now()
);
create index wears_user_day_idx on public.wears (user_id, worn_on desc);

create table public.wear_items (
  wear_id uuid not null references public.wears (id) on delete cascade,
  item_id uuid not null references public.items (id) on delete cascade,
  primary key (wear_id, item_id)
);
create index wear_items_item_idx on public.wear_items (item_id);

-- ---------------------------------------------------------------------------
-- Okidači za updated_at
-- ---------------------------------------------------------------------------
create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger items_set_updated_at before update on public.items
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security: svatko vidi i mijenja samo svoje
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.items enable row level security;
alter table public.wears enable row level security;
alter table public.wear_items enable row level security;

create policy "profiles: vlastiti redak" on public.profiles
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "items: vlastiti redci" on public.items
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "wears: vlastiti redci" on public.wears
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- wear_items nema user_id: pripada korisniku preko nošenja (i predmeta).
create policy "wear_items: preko vlastitog nošenja" on public.wear_items
  for all to authenticated
  using (exists (select 1 from public.wears w where w.id = wear_id and w.user_id = auth.uid()))
  with check (
    exists (select 1 from public.wears w where w.id = wear_id and w.user_id = auth.uid())
    and exists (select 1 from public.items i where i.id = item_id and i.user_id = auth.uid())
  );

-- ---------------------------------------------------------------------------
-- Storage: privatni bucket "photos"; svaki korisnik samo u svojoj mapi <user_id>/
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('photos', 'photos', false)
on conflict (id) do nothing;

create policy "photos: čitanje vlastite mape" on storage.objects
  for select to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "photos: upis u vlastitu mapu" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "photos: izmjena u vlastitoj mapi" on storage.objects
  for update to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "photos: brisanje iz vlastite mape" on storage.objects
  for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
