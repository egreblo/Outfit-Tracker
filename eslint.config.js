// ESLint + pravila ARHITEKTURE.
//
// Aplikacija je podijeljena u slojeve (vidi docs/ARHITEKTURA.md). Pravila ispod
// ne dopuštaju da sloj uveze nešto iz sloja koji "ne smije" poznavati, pa se
// odvojenost slojeva provjerava automatski (npm run lint), a ne samo dogovorom.
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';

/** Npm paketi koje domena i čisti slojevi ne smiju poznavati. */
const INFRA_PACKAGES = [
  '@supabase/supabase-js',
  'dexie',
  '@huggingface/transformers',
  '@tanstack/react-query',
  'react-router-dom',
];
const REACT_PACKAGES = ['react', 'react-dom'];

/** Gradi pravilo "ovaj sloj ne smije uvoziti ove slojeve/pakete". */
function layerRule(layerName, forbiddenFolders, forbiddenPackages = []) {
  return {
    files: [`src/${layerName}/**/*.{ts,tsx}`],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: forbiddenPackages.map((name) => ({
            name,
            message: `Sloj "${layerName}" ne smije koristiti paket "${name}" (vidi docs/ARHITEKTURA.md).`,
          })),
          patterns: [
            {
              group: forbiddenFolders.map((f) => `**/${f}/**`),
              message: `Sloj "${layerName}" ne smije uvoziti iz: ${forbiddenFolders.join(', ')} (vidi docs/ARHITEKTURA.md).`,
            },
          ],
        },
      ],
    },
  };
}

export default tseslint.config(
  { ignores: ['dist', 'dev-dist', 'node_modules', 'public', 'coverage'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
    },
  },

  // Skripte za razvoj (npr. izračun otisaka za procjenu vrste) rade u Nodeu.
  { files: ['scripts/**/*.mjs'], languageOptions: { globals: globals.node } },

  // --- Pravila slojeva (od "najčišćeg" prema "najprljavijem") ---------------
  // domain: čista logika i sučelja (portovi). Ne zna ni za što drugo.
  layerRule(
    'domain',
    ['data', 'services', 'app', 'queries', 'ui', 'features', 'i18n'],
    [...INFRA_PACKAGES, ...REACT_PACKAGES],
  ),
  // data: adapteri za bazu i pohranu. Zna samo za domenu.
  layerRule('data', ['services', 'app', 'queries', 'ui', 'features', 'i18n'], [...REACT_PACKAGES, '@tanstack/react-query', 'react-router-dom']),
  // services: adapteri za vanjske usluge (prognoza, ML). Zna samo za domenu.
  layerRule('services', ['data', 'app', 'queries', 'ui', 'features', 'i18n'], [...REACT_PACKAGES, '@tanstack/react-query', 'react-router-dom']),
  // queries: React Query kuke koje koriste portove. Ne zna za konkretne adaptere ni za UI.
  layerRule('queries', ['data', 'services', 'app', 'ui', 'features'], ['@supabase/supabase-js', 'dexie', '@huggingface/transformers']),
  // lib: sitni pomoćnici (formatiranje, kamera). Zna samo za domenu (tipove), bez pristupa podacima.
  layerRule('lib', ['data', 'services', 'app', 'queries', 'ui', 'features', 'i18n'], ['@supabase/supabase-js', 'dexie', '@huggingface/transformers', '@tanstack/react-query', 'react-router-dom']),
  // ui: dizajn sustav. Bez poslovne logike i bez pristupa podacima.
  layerRule('ui', ['data', 'services', 'app', 'queries', 'features'], ['@supabase/supabase-js', 'dexie', '@huggingface/transformers', '@tanstack/react-query']),
  // features: ekrani. Podatke dobivaju samo preko "queries", ne izravno iz adaptera.
  layerRule('features', ['data', 'services', 'app'], ['@supabase/supabase-js', 'dexie', '@huggingface/transformers']),
  // app: korijen aplikacije (sastavljanje) smije sve.
);
