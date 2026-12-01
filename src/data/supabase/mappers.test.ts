import { describe, expect, it } from 'vitest';
import { itemFromRow, itemToRow, profileFromRow, profileToRow, wearFromRow, type ItemRow } from './mappers';

const row: ItemRow = {
  id: 'i1',
  name: 'Bijela majica',
  kind: 'tshirt',
  zone: 'body',
  layer: 'base',
  style_variant: 'tee-short',
  color_name: 'white',
  color_hex: '#F7F5EE',
  seasons: ['spring', 'summer'],
  temp_bands: ['warm', 'hot'],
  waterproof: false,
  fit: 'regular',
  size: 'M',
  brand: 'Zara',
  material: null,
  condition: 'new',
  price_cents: 2000,
  purchased_on: '2026-03-14',
  store: null,
  notes: null,
  photo_key: 'k1',
  archived_at: null,
  archive_reason: null,
  created_at: '2026-03-14T10:00:00+00:00',
  updated_at: '2026-03-14T10:00:00+00:00',
};

describe('supabase mapperi', () => {
  it('itemFromRow pretvara snake_case u domenski oblik', () => {
    const item = itemFromRow(row);
    expect(item).toMatchObject({
      id: 'i1',
      styleVariant: 'tee-short',
      color: { name: 'white', hex: '#F7F5EE' },
      tempBands: ['warm', 'hot'],
      priceCents: 2000,
      purchasedOn: '2026-03-14',
      photoKey: 'k1',
    });
  });

  it('itemToRow šalje samo zadana polja', () => {
    expect(itemToRow({ name: 'Nova', brand: null })).toEqual({ name: 'Nova', brand: null });
    expect(itemToRow({ color: { name: 'black', hex: '#2B2B2B' }, styleVariant: 'tank' })).toEqual({
      color_name: 'black',
      color_hex: '#2B2B2B',
      style_variant: 'tank',
    });
    expect(itemToRow({})).toEqual({});
  });

  it('wearFromRow skuplja id-eve predmeta', () => {
    const wear = wearFromRow({
      id: 'w1',
      worn_on: '2026-11-30',
      source: 'manual',
      photo_key: null,
      created_at: '2026-11-30T08:00:00+00:00',
      wear_items: [{ item_id: 'a' }, { item_id: 'b' }],
    });
    expect(wear.itemIds).toEqual(['a', 'b']);
    expect(wear.wornOn).toBe('2026-11-30');
  });

  it('profil: kružna pretvorba', () => {
    const profile = profileFromRow({
      display_name: 'Ana',
      gender: 'male',
      height_cm: 180,
      birth_date: null,
      city: 'Split',
      latitude: 43.5,
      longitude: 16.4,
      leg_torso_ratio: 25,
      reminder_time: '07:30',
      keep_outfit_photos: false,
    });
    expect(profile).toMatchObject({ displayName: 'Ana', gender: 'male', legTorsoRatio: 25, keepOutfitPhotos: false });
    expect(profileToRow({ legTorsoRatio: 10 })).toEqual({ leg_torso_ratio: 10 });
  });
});
