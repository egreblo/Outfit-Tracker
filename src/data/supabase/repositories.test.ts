import type { SupabaseClient } from '@supabase/supabase-js';
import { describe, expect, it } from 'vitest';
import { DEFAULT_PROFILE } from '@/domain';
import type { ProfileRow } from './mappers';
import { createSupabaseProfile } from './repositories';

type Call = [method: string, args: unknown[]];
interface Reply {
  data: unknown;
  error: unknown;
}

/**
 * Lažni Supabase klijent. Svaki lanac poziva (`from('profiles').update(…).eq(…)…`) se bilježi,
 * a kad se na njega čeka (await) vraća sljedeći unaprijed zadani odgovor, kao pravi klijent.
 */
function fakeSupabase(replies: Reply[], userId = 'korisnik-1') {
  const chains: Call[][] = [];
  const chainOf = (calls: Call[]): unknown =>
    new Proxy(
      {},
      {
        get(_target, method) {
          if (method === 'then') {
            const reply = replies.shift() ?? { data: null, error: new Error('Test nije zadao odgovor.') };
            return (resolve: (value: Reply) => void) => resolve(reply);
          }
          return (...args: unknown[]) => {
            calls.push([String(method), args]);
            return chainOf(calls);
          };
        },
      },
    );
  const client = {
    from: (table: string) => {
      const calls: Call[] = [['from', [table]]];
      chains.push(calls);
      return chainOf(calls);
    },
    auth: { getSession: () => Promise.resolve({ data: { session: { user: { id: userId } } } }) },
  };
  return { sb: client as unknown as SupabaseClient, chains };
}

const row: ProfileRow = {
  display_name: 'Ana',
  gender: 'female',
  height_cm: null,
  birth_date: null,
  city: 'Zagreb',
  latitude: 45.815,
  longitude: 15.9819,
  leg_torso_ratio: 0,
  reminder_time: null,
  keep_outfit_photos: true,
};

describe('createSupabaseProfile', () => {
  it('get: vraća postojeći profil', async () => {
    const { sb, chains } = fakeSupabase([{ data: row, error: null }]);
    const profile = await createSupabaseProfile(sb).get();
    expect(profile.displayName).toBe('Ana');
    expect(chains).toHaveLength(1); // samo čitanje, bez stvaranja novog retka
  });

  it('get: kad retka još nema (prvi put), stvara profil sa zadanim vrijednostima', async () => {
    const { sb, chains } = fakeSupabase([
      { data: null, error: null },
      { data: row, error: null },
    ]);
    await createSupabaseProfile(sb).get();
    expect(chains[1]?.[1]).toEqual(['insert', [expect.objectContaining({ city: DEFAULT_PROFILE.city, gender: DEFAULT_PROFILE.gender })]]);
  });

  it('get: grešku baze (npr. nedostaju ovlasti) baca dalje da je ekran prikaže', async () => {
    const { sb } = fakeSupabase([{ data: null, error: new Error('permission denied for table profiles') }]);
    await expect(createSupabaseProfile(sb).get()).rejects.toThrow('permission denied for table profiles');
  });

  it('save: izmjena je vezana uz redak prijavljenog korisnika, nikad UPDATE bez uvjeta', async () => {
    const { sb, chains } = fakeSupabase([
      { data: row, error: null },
      { data: { ...row, display_name: 'Iva' }, error: null },
    ]);
    const saved = await createSupabaseProfile(sb).save({ displayName: 'Iva' });

    const update = chains[1];
    expect(update?.map(([method]) => method)).toEqual(['from', 'update', 'eq', 'select', 'single']);
    expect(update?.[1]?.[1][0]).toMatchObject({ display_name: 'Iva', city: 'Zagreb' });
    expect(update?.[2]).toEqual(['eq', ['user_id', 'korisnik-1']]);
    expect(saved.displayName).toBe('Iva');
  });
});
