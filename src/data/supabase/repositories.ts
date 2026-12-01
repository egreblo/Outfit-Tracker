/**
 * Supabase adapteri: implementiraju portove iz domene nad Postgresom i Storageom.
 *
 * Sigurnost: svaka tablica ima Row Level Security (vidi supabase/migrations), pa
 * korisnik može čitati/pisati samo svoje retke. Zato u INSERT-ima nigdje ne šaljemo
 * user_id — baza ga sama postavlja (default auth.uid()). Tablice moraju imati i GRANT
 * za ulogu authenticated (migracija ..._grants.sql), inače baza javlja "permission denied".
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  DEFAULT_PROFILE,
  type AuthService,
  type ImageStore,
  type ItemRepository,
  type Profile,
  type ProfileRepository,
  type Session,
  type Wear,
  type WearRepository,
} from '@/domain';
import {
  itemFromRow,
  itemToRow,
  profileFromRow,
  profileToRow,
  wearFromRow,
  type ItemRow,
  type ProfileRow,
  type WearRow,
} from './mappers';

/** Ime Storage "bucketa" (stvara ga SQL migracija). */
const PHOTO_BUCKET = 'photos';

/** Id prijavljenog korisnika, iz sesije spremljene u pregledniku (bez poziva mreži). */
async function currentUserId(sb: SupabaseClient): Promise<string> {
  const { data } = await sb.auth.getSession();
  const userId = data.session?.user.id;
  if (!userId) throw new Error('Nema prijavljenog korisnika.');
  return userId;
}

export function createSupabaseItems(sb: SupabaseClient): ItemRepository {
  return {
    async list() {
      const { data, error } = await sb.from('items').select('*').is('archived_at', null).order('created_at');
      if (error) throw error;
      return (data as ItemRow[]).map(itemFromRow);
    },
    async get(id) {
      const { data, error } = await sb.from('items').select('*').eq('id', id).maybeSingle();
      if (error) throw error;
      return data ? itemFromRow(data as ItemRow) : null;
    },
    async create(input) {
      const { data, error } = await sb.from('items').insert(itemToRow(input)).select('*').single();
      if (error) throw error;
      return itemFromRow(data as ItemRow);
    },
    async update(id, patch) {
      const { data, error } = await sb.from('items').update(itemToRow(patch)).eq('id', id).select('*').single();
      if (error) throw error;
      return itemFromRow(data as ItemRow);
    },
    async archive(id, reason) {
      const { error } = await sb.from('items').update({ archived_at: new Date().toISOString(), archive_reason: reason }).eq('id', id);
      if (error) throw error;
    },
    async remove(id) {
      const { error } = await sb.from('items').delete().eq('id', id);
      if (error) throw error;
    },
  };
}

export function createSupabaseWears(sb: SupabaseClient): WearRepository {
  const select = 'id, worn_on, source, photo_key, created_at, wear_items(item_id)';
  return {
    async list(range) {
      let query = sb.from('wears').select(select).order('worn_on').order('created_at');
      if (range?.from) query = query.gte('worn_on', range.from);
      if (range?.to) query = query.lte('worn_on', range.to);
      const { data, error } = await query;
      if (error) throw error;
      return (data as unknown as WearRow[]).map(wearFromRow);
    },
    async log(input) {
      const { data, error } = await sb
        .from('wears')
        .insert({ worn_on: input.wornOn, source: input.source, photo_key: input.photoKey })
        .select('id, worn_on, source, photo_key, created_at')
        .single();
      if (error) throw error;
      const row = data as Omit<WearRow, 'wear_items'>;
      if (input.itemIds.length > 0) {
        const { error: linkError } = await sb.from('wear_items').insert(input.itemIds.map((item_id) => ({ wear_id: row.id, item_id })));
        if (linkError) {
          await sb.from('wears').delete().eq('id', row.id); // nema "pola-spremljenog" nošenja
          throw linkError;
        }
      }
      const wear: Wear = wearFromRow({ ...row, wear_items: input.itemIds.map((item_id) => ({ item_id })) });
      return wear;
    },
    async remove(id) {
      const { error } = await sb.from('wears').delete().eq('id', id);
      if (error) throw error;
    },
  };
}

export function createSupabaseProfile(sb: SupabaseClient): ProfileRepository {
  async function fetchRow(): Promise<ProfileRow | null> {
    const { data, error } = await sb.from('profiles').select('*').maybeSingle();
    if (error) throw error;
    return (data as ProfileRow | null) ?? null;
  }
  return {
    async get() {
      const row = await fetchRow();
      if (row) return profileFromRow(row);
      // Prvi put: stvori profil sa zadanim vrijednostima.
      const { data, error } = await sb.from('profiles').insert(profileToRow(DEFAULT_PROFILE)).select('*').single();
      if (error) throw error;
      return profileFromRow(data as ProfileRow);
    },
    async save(patch) {
      const current = await this.get();
      const next: Profile = { ...current, ...patch };
      // UPDATE ide uvijek s uvjetom: Supabase (pg-safeupdate) može odbiti izmjenu bez WHERE-a,
      // a ovako je i jasno čiji se redak mijenja (RLS ga ionako ograničava na vlastiti).
      const { data, error } = await sb
        .from('profiles')
        .update(profileToRow(next))
        .eq('user_id', await currentUserId(sb))
        .select('*')
        .single();
      if (error) throw error;
      return profileFromRow(data as ProfileRow);
    },
  };
}

export function createSupabaseImages(sb: SupabaseClient): ImageStore {
  // Potpisane adrese vrijede 1 sat; pamtimo ih nešto kraće da ne uzimamo svaki put novu.
  const SIGNED_SECONDS = 3600;
  const cache = new Map<string, { url: string; expiresAt: number }>();

  async function pathFor(key: string): Promise<string> {
    return `${await currentUserId(sb)}/${key}`;
  }

  return {
    async put(key, blob) {
      const { error } = await sb.storage.from(PHOTO_BUCKET).upload(await pathFor(key), blob, {
        upsert: true,
        contentType: blob.type || 'image/webp',
      });
      if (error) throw error;
      cache.delete(key);
    },
    async getUrl(key) {
      const hit = cache.get(key);
      if (hit && hit.expiresAt > Date.now()) return hit.url;
      const { data, error } = await sb.storage.from(PHOTO_BUCKET).createSignedUrl(await pathFor(key), SIGNED_SECONDS);
      if (error || !data) return null;
      cache.set(key, { url: data.signedUrl, expiresAt: Date.now() + (SIGNED_SECONDS - 300) * 1000 });
      return data.signedUrl;
    },
    async remove(key) {
      cache.delete(key);
      const { error } = await sb.storage.from(PHOTO_BUCKET).remove([await pathFor(key)]);
      if (error) throw error;
    },
  };
}

function toSession(session: { user: { id: string; email?: string | null } } | null): Session | null {
  return session ? { userId: session.user.id, email: session.user.email ?? '' } : null;
}

export function createSupabaseAuth(sb: SupabaseClient): AuthService {
  return {
    async getSession() {
      const { data } = await sb.auth.getSession();
      return toSession(data.session);
    },
    onChange(callback) {
      const { data } = sb.auth.onAuthStateChange((_event, session) => callback(toSession(session)));
      return () => data.subscription.unsubscribe();
    },
    async signIn(email, password) {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw error;
    },
    async signUp(email, password) {
      const { data, error } = await sb.auth.signUp({ email, password });
      if (error) throw error;
      // Ako je potvrda e-pošte uključena, nema sesije dok korisnik ne klikne poveznicu.
      return { needsEmailConfirmation: !data.session };
    },
    async signOut() {
      const { error } = await sb.auth.signOut();
      if (error) throw error;
    },
  };
}

export function createSupabaseData(sb: SupabaseClient) {
  return {
    items: createSupabaseItems(sb),
    wears: createSupabaseWears(sb),
    profile: createSupabaseProfile(sb),
    images: createSupabaseImages(sb),
    auth: createSupabaseAuth(sb),
  };
}
