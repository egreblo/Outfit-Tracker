/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

interface ImportMetaEnv {
  /** Adresa Supabase projekta. Prazno = demo način. */
  readonly VITE_SUPABASE_URL?: string;
  /** Javni "anon" ključ Supabase projekta. */
  readonly VITE_SUPABASE_ANON_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
