/**
 * Lokalna baza u pregledniku (IndexedDB preko Dexie-ja).
 * Koristi se u DEMO načinu (kad Supabase nije podešen) i u testovima.
 */
import Dexie, { type Table } from 'dexie';
import type { Item, Profile, Wear } from '@/domain';

export interface ImageRecord {
  key: string;
  blob: Blob;
}

export interface ProfileRecord extends Profile {
  /** Uvijek "me" — u lokalnoj bazi postoji samo jedan profil. */
  id: 'me';
}

export interface MetaRecord {
  key: string;
  value: string;
}

export class LocalDb extends Dexie {
  items!: Table<Item, string>;
  wears!: Table<Wear, string>;
  profile!: Table<ProfileRecord, string>;
  images!: Table<ImageRecord, string>;
  meta!: Table<MetaRecord, string>;

  constructor(name = 'pametni-ormar') {
    super(name);
    // Prvi argument stores(): ključ + indeksi. Nova verzija sheme = novi this.version(2)...
    this.version(1).stores({
      items: 'id, zone',
      wears: 'id, wornOn',
      profile: 'id',
      images: 'key',
      meta: 'key',
    });
  }
}
