/**
 * Lokalni adapteri: implementiraju portove iz domene nad IndexedDB-om.
 * Isto sučelje kao Supabase adapteri (src/data/supabase), pa ih UI ne razlikuje.
 */
import {
  DEFAULT_PROFILE,
  type ImageStore,
  type Item,
  type ItemRepository,
  type Profile,
  type ProfileRepository,
  type Wear,
  type WearRepository,
} from '@/domain';
import type { LocalDb } from './db';

const nowIso = () => new Date().toISOString();

export function createLocalItems(db: LocalDb): ItemRepository {
  return {
    async list() {
      const all = await db.items.toArray();
      return all.filter((i) => !i.archivedAt).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    },
    async get(id) {
      return (await db.items.get(id)) ?? null;
    },
    async create(input) {
      const now = nowIso();
      const item: Item = { ...input, id: crypto.randomUUID(), archivedAt: null, archiveReason: null, createdAt: now, updatedAt: now };
      await db.items.add(item);
      return item;
    },
    async update(id, patch) {
      const current = await db.items.get(id);
      if (!current) throw new Error('Predmet ne postoji.');
      const next: Item = { ...current, ...patch, updatedAt: nowIso() };
      await db.items.put(next);
      return next;
    },
    async archive(id, reason) {
      await db.items.update(id, { archivedAt: nowIso(), archiveReason: reason, updatedAt: nowIso() });
    },
    async remove(id) {
      await db.items.delete(id);
    },
  };
}

export function createLocalWears(db: LocalDb): WearRepository {
  return {
    async list(range) {
      const all = await db.wears.toArray();
      return all
        .filter((w) => (!range?.from || w.wornOn >= range.from) && (!range?.to || w.wornOn <= range.to))
        .sort((a, b) => a.wornOn.localeCompare(b.wornOn) || a.createdAt.localeCompare(b.createdAt));
    },
    async log(input) {
      const wear: Wear = { ...input, id: crypto.randomUUID(), createdAt: nowIso() };
      await db.wears.add(wear);
      return wear;
    },
    async remove(id) {
      await db.wears.delete(id);
    },
  };
}

export function createLocalProfile(db: LocalDb): ProfileRepository {
  return {
    async get() {
      const record = await db.profile.get('me');
      if (!record) return { ...DEFAULT_PROFILE };
      const { id: _id, ...profile } = record;
      return profile;
    },
    async save(patch) {
      const current = await this.get();
      const next: Profile = { ...current, ...patch };
      await db.profile.put({ ...next, id: 'me' });
      return next;
    },
  };
}

export function createLocalImages(db: LocalDb): ImageStore {
  // Objektne adrese se pamte da se ista slika ne pretvara u novu adresu pri svakom prikazu.
  const urls = new Map<string, string>();
  const forget = (key: string) => {
    const url = urls.get(key);
    if (url) URL.revokeObjectURL(url);
    urls.delete(key);
  };
  return {
    async put(key, blob) {
      forget(key);
      await db.images.put({ key, blob });
    },
    async getUrl(key) {
      const cached = urls.get(key);
      if (cached) return cached;
      const record = await db.images.get(key);
      if (!record) return null;
      const url = URL.createObjectURL(record.blob);
      urls.set(key, url);
      return url;
    },
    async remove(key) {
      forget(key);
      await db.images.delete(key);
    },
  };
}

export function createLocalData(db: LocalDb) {
  return {
    items: createLocalItems(db),
    wears: createLocalWears(db),
    profile: createLocalProfile(db),
    images: createLocalImages(db),
  };
}
