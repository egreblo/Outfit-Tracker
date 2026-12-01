/**
 * Supabase klijent. Podešava se varijablama okruženja (vidi .env.example).
 * Ako nisu zadane, aplikacija radi u demo načinu (src/data/local).
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(url && anonKey);

export function createSupabase(): SupabaseClient {
  if (!url || !anonKey) throw new Error('Supabase nije podešen (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY).');
  return createClient(url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      // PKCE vraća "?code=…" u adresi (a ne "#access_token=…"), pa se ne sudara s HashRouterom.
      flowType: 'pkce',
    },
  });
}
