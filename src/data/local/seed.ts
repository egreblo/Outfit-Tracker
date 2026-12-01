/**
 * Demo podaci za lokalni način: ormar od petnaestak komada i ~50 dana nošenja,
 * da ekrani (statistika, silueta, zaboravljeno…) odmah imaju što prikazati.
 */
import { addDays, colorRef, defaultsForKind, type ColorName, type DayString, type GarmentKind, type Item, type Wear } from '@/domain';
import type { LocalDb } from './db';

interface SeedItem {
  key: string;
  name: string;
  kind: GarmentKind;
  color: ColorName;
  priceCents?: number;
  /** Prije koliko dana je "kupljen" (utječe na "zaboravljeno"). */
  ageDays: number;
}

const SEED_ITEMS: SeedItem[] = [
  { key: 'whiteTee', name: 'Bijela majica', kind: 'tshirt', color: 'white', priceCents: 2000, ageDays: 300 },
  { key: 'blueShirt', name: 'Plava košulja', kind: 'shirt', color: 'lightblue', priceCents: 3500, ageDays: 260 },
  { key: 'blackTee', name: 'Crna majica', kind: 'tshirt', color: 'black', priceCents: 1800, ageDays: 240 },
  { key: 'graySweater', name: 'Sivi džemper', kind: 'sweater', color: 'gray', priceCents: 4500, ageDays: 200 },
  { key: 'blackJacket', name: 'Crna jakna', kind: 'jacket', color: 'black', priceCents: 9000, ageDays: 400 },
  { key: 'brownVest', name: 'Smeđa vesta', kind: 'vest', color: 'brown', priceCents: 5500, ageDays: 110 },
  { key: 'jeans', name: 'Traperice', kind: 'jeans', color: 'blue', priceCents: 4200, ageDays: 350 },
  { key: 'blackPants', name: 'Crne hlače', kind: 'trousers', color: 'black', priceCents: 3900, ageDays: 280 },
  { key: 'beigePants', name: 'Bež hlače', kind: 'trousers', color: 'beige', priceCents: 3600, ageDays: 180 },
  { key: 'greenDress', name: 'Zelena haljina', kind: 'dress', color: 'green', priceCents: 6000, ageDays: 150 },
  { key: 'shorts', name: 'Kratke hlače', kind: 'shorts', color: 'beige', priceCents: 2500, ageDays: 330 },
  { key: 'blackSneakers', name: 'Crne tenisice', kind: 'sneakers', color: 'black', priceCents: 5000, ageDays: 380 },
  { key: 'whiteSneakers', name: 'Bijele tenisice', kind: 'sneakers', color: 'white', priceCents: 6000, ageDays: 220 },
  { key: 'brownBoots', name: 'Smeđe čizme', kind: 'boots', color: 'brown', priceCents: 9000, ageDays: 300 },
  { key: 'grayScarf', name: 'Sivi šal', kind: 'scarf', color: 'gray', priceCents: 1500, ageDays: 250 },
];

/** Popunjava lokalnu bazu jednom (zastavica u tablici "meta"). */
export async function seedDemoData(db: LocalDb, today: DayString): Promise<void> {
  if (await db.meta.get('seeded')) return;
  if ((await db.items.count()) > 0) {
    await db.meta.put({ key: 'seeded', value: '1' });
    return;
  }

  const ids: Record<string, string> = {};
  const items: Item[] = SEED_ITEMS.map((seed) => {
    const id = crypto.randomUUID();
    ids[seed.key] = id;
    const created = `${addDays(today, -seed.ageDays)}T09:00:00.000Z`;
    return {
      id,
      name: seed.name,
      kind: seed.kind,
      ...defaultsForKind(seed.kind),
      color: colorRef(seed.color),
      fit: null,
      size: null,
      brand: null,
      material: null,
      condition: 'new',
      priceCents: seed.priceCents ?? null,
      purchasedOn: null,
      store: null,
      notes: null,
      photoKey: null,
      archivedAt: null,
      archiveReason: null,
      createdAt: created,
      updatedAt: created,
    };
  });

  // Nošenje: ~50 dana rotacije (vesta se namjerno ne nosi — da bude "zaboravljena").
  const tops = ['whiteTee', 'blueShirt', 'blackTee', 'graySweater'];
  const bottoms = ['jeans', 'blackPants', 'jeans', 'beigePants'];
  const shoes = ['blackSneakers', 'whiteSneakers', 'blackSneakers', 'brownBoots'];
  const wears: Wear[] = [];
  for (let back = 50; back >= 2; back--) {
    const day = addDays(today, -back);
    const picks = [tops[back % tops.length], bottoms[back % bottoms.length], shoes[back % shoes.length]];
    if (back % 3 === 0) picks.push('blackJacket');
    if (back % 7 === 0) picks.push('grayScarf');
    wears.push(makeWear(day, picks.map((k) => ids[k as string] as string)));
  }
  // Jučer: točno kao na dizajnu.
  wears.push(makeWear(addDays(today, -1), [ids.whiteTee, ids.jeans, ids.blackSneakers].map((id) => id as string)));

  await db.transaction('rw', db.items, db.wears, db.meta, async () => {
    await db.items.bulkAdd(items);
    await db.wears.bulkAdd(wears);
    await db.meta.put({ key: 'seeded', value: '1' });
  });
}

function makeWear(day: DayString, itemIds: string[]): Wear {
  return { id: crypto.randomUUID(), wornOn: day, itemIds, source: 'manual', photoKey: null, createdAt: `${day}T08:00:00.000Z` };
}
