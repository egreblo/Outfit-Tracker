/**
 * Pretvorba između redaka baze (snake_case) i domenskih objekata (camelCase).
 * Jedino mjesto koje zna imena stupaca — promjena sheme dira samo ovu datoteku
 * i SQL migraciju.
 */
import type {
  ArchiveReason,
  ColorName,
  Condition,
  Fit,
  GarmentKind,
  Gender,
  Item,
  ItemPatch,
  Layer,
  Profile,
  Season,
  StyleVariant,
  TempBand,
  WearSource,
  Wear,
  Zone,
} from '@/domain';

export interface ItemRow {
  id: string;
  name: string;
  kind: string;
  zone: string;
  layer: string | null;
  style_variant: string;
  color_name: string;
  color_hex: string;
  seasons: string[];
  temp_bands: string[];
  waterproof: boolean;
  fit: string | null;
  size: string | null;
  brand: string | null;
  material: string | null;
  condition: string;
  price_cents: number | null;
  purchased_on: string | null;
  store: string | null;
  notes: string | null;
  photo_key: string | null;
  archived_at: string | null;
  archive_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface WearRow {
  id: string;
  worn_on: string;
  source: string;
  photo_key: string | null;
  created_at: string;
  wear_items: Array<{ item_id: string }>;
}

export interface ProfileRow {
  display_name: string;
  gender: string;
  height_cm: number | null;
  birth_date: string | null;
  city: string;
  latitude: number | null;
  longitude: number | null;
  leg_torso_ratio: number;
  reminder_time: string | null;
  keep_outfit_photos: boolean;
}

// Baza čuva tekst; ovdje ga vraćamo u uže domenske tipove (vrijednosti čuvaju CHECK ograničenja/aplikacija).
export function itemFromRow(row: ItemRow): Item {
  return {
    id: row.id,
    name: row.name,
    kind: row.kind as GarmentKind,
    zone: row.zone as Zone,
    layer: row.layer as Layer | null,
    styleVariant: row.style_variant as StyleVariant,
    color: { name: row.color_name as ColorName, hex: row.color_hex },
    seasons: row.seasons as Season[],
    tempBands: row.temp_bands as TempBand[],
    waterproof: row.waterproof,
    fit: row.fit as Fit | null,
    size: row.size,
    brand: row.brand,
    material: row.material,
    condition: row.condition as Condition,
    priceCents: row.price_cents,
    purchasedOn: row.purchased_on,
    store: row.store,
    notes: row.notes,
    photoKey: row.photo_key,
    archivedAt: row.archived_at,
    archiveReason: row.archive_reason as ArchiveReason | null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** Domenski (djelomični) predmet -> stupci baze. Uključuje samo polja koja su zadana. */
export function itemToRow(patch: ItemPatch): Record<string, unknown> {
  const row: Record<string, unknown> = {};
  const set = (column: string, value: unknown) => {
    if (value !== undefined) row[column] = value;
  };
  set('name', patch.name);
  set('kind', patch.kind);
  set('zone', patch.zone);
  set('layer', patch.layer);
  set('style_variant', patch.styleVariant);
  if (patch.color) {
    row.color_name = patch.color.name;
    row.color_hex = patch.color.hex;
  }
  set('seasons', patch.seasons);
  set('temp_bands', patch.tempBands);
  set('waterproof', patch.waterproof);
  set('fit', patch.fit);
  set('size', patch.size);
  set('brand', patch.brand);
  set('material', patch.material);
  set('condition', patch.condition);
  set('price_cents', patch.priceCents);
  set('purchased_on', patch.purchasedOn);
  set('store', patch.store);
  set('notes', patch.notes);
  set('photo_key', patch.photoKey);
  return row;
}

export function wearFromRow(row: WearRow): Wear {
  return {
    id: row.id,
    wornOn: row.worn_on,
    itemIds: row.wear_items.map((wi) => wi.item_id),
    source: row.source as WearSource,
    photoKey: row.photo_key,
    createdAt: row.created_at,
  };
}

export function profileFromRow(row: ProfileRow): Profile {
  return {
    displayName: row.display_name,
    gender: row.gender as Gender,
    heightCm: row.height_cm,
    birthDate: row.birth_date,
    city: row.city,
    latitude: row.latitude,
    longitude: row.longitude,
    legTorsoRatio: row.leg_torso_ratio,
    reminderTime: row.reminder_time,
    keepOutfitPhotos: row.keep_outfit_photos,
  };
}

export function profileToRow(patch: Partial<Profile>): Record<string, unknown> {
  const row: Record<string, unknown> = {};
  const set = (column: string, value: unknown) => {
    if (value !== undefined) row[column] = value;
  };
  set('display_name', patch.displayName);
  set('gender', patch.gender);
  set('height_cm', patch.heightCm);
  set('birth_date', patch.birthDate);
  set('city', patch.city);
  set('latitude', patch.latitude);
  set('longitude', patch.longitude);
  set('leg_torso_ratio', patch.legTorsoRatio);
  set('reminder_time', patch.reminderTime);
  set('keep_outfit_photos', patch.keepOutfitPhotos);
  return row;
}
