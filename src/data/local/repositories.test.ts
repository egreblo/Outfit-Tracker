import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_PROFILE, defaultsForKind, colorRef, type NewItem } from '@/domain';
import { LocalDb } from './db';
import { createLocalData } from './repositories';
import { seedDemoData } from './seed';

function newItem(overrides: Partial<NewItem> = {}): NewItem {
  return {
    name: 'Bijela majica',
    kind: 'tshirt',
    ...defaultsForKind('tshirt'),
    color: colorRef('white'),
    fit: null,
    size: null,
    brand: null,
    material: null,
    condition: 'new',
    priceCents: 2000,
    purchasedOn: null,
    store: null,
    notes: null,
    photoKey: null,
    ...overrides,
  };
}

let db: LocalDb;
let data: ReturnType<typeof createLocalData>;

beforeEach(async () => {
  db = new LocalDb(`test-${Math.random()}`);
  data = createLocalData(db);
});

describe('lokalni repozitoriji', () => {
  it('stvara, čita, mijenja i arhivira predmet', async () => {
    const created = await data.items.create(newItem());
    expect(created.id).toBeTruthy();
    expect((await data.items.list()).map((i) => i.id)).toEqual([created.id]);

    const updated = await data.items.update(created.id, { name: 'Crna majica', brand: 'Zara' });
    expect(updated).toMatchObject({ name: 'Crna majica', brand: 'Zara' });

    await data.items.archive(created.id, 'donated');
    expect(await data.items.list()).toEqual([]);
    expect((await data.items.get(created.id))?.archiveReason).toBe('donated');
  });

  it('bilježi nošenja i filtrira po rasponu', async () => {
    await data.wears.log({ wornOn: '2026-11-28', itemIds: ['a'], source: 'manual', photoKey: null });
    await data.wears.log({ wornOn: '2026-11-30', itemIds: ['b'], source: 'generator', photoKey: null });
    expect(await data.wears.list()).toHaveLength(2);
    const range = await data.wears.list({ from: '2026-11-29' });
    expect(range.map((w) => w.itemIds)).toEqual([['b']]);
  });

  it('profil: zadani, pa spremljen', async () => {
    expect(await data.profile.get()).toEqual(DEFAULT_PROFILE);
    const saved = await data.profile.save({ gender: 'male', legTorsoRatio: 40 });
    expect(saved).toMatchObject({ gender: 'male', legTorsoRatio: 40, city: 'Zagreb' });
    expect(await data.profile.get()).toEqual(saved);
  });

  it('slike: spremanje i dohvat adrese', async () => {
    expect(await data.images.getUrl('x')).toBeNull();
    await data.images.put('x', new Blob(['abc'], { type: 'image/png' }));
    expect(await data.images.getUrl('x')).toMatch(/^blob:/);
    await data.images.remove('x');
    expect(await data.images.getUrl('x')).toBeNull();
  });

  it('seed popunjava demo podatke samo jednom', async () => {
    await seedDemoData(db, '2026-12-01');
    const count = (await data.items.list()).length;
    expect(count).toBeGreaterThan(10);
    expect((await data.wears.list()).length).toBeGreaterThan(30);
    await seedDemoData(db, '2026-12-01');
    expect((await data.items.list()).length).toBe(count);
  });
});
