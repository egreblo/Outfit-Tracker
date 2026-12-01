/** Pomoćne tvornice za testove (ne koriste se u aplikaciji). */
import { defaultsForKind } from './catalog';
import { colorRef } from './colors';
import type { Id, Item, Weather, Wear } from './types';
import type { ColorName, GarmentKind } from './vocabulary';

let counter = 0;

/** Predmet za testove: boja se zadaje imenom (npr. 'blue'), ostalo kao u Item. */
type ItemOverrides = Omit<Partial<Item>, 'color'> & { color?: ColorName };

export function makeItem(overrides: ItemOverrides = {}): Item {
  const { kind = 'tshirt' as GarmentKind, color = 'white', ...rest } = overrides;
  counter += 1;
  return {
    id: `item-${counter}`,
    name: `${kind} ${color}`,
    kind,
    ...defaultsForKind(kind),
    color: colorRef(color),
    fit: null,
    size: null,
    brand: null,
    material: null,
    condition: 'new',
    priceCents: null,
    purchasedOn: null,
    store: null,
    notes: null,
    photoKey: null,
    archivedAt: null,
    archiveReason: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...rest,
  } as Item;
}

export function makeWear(wornOn: string, itemIds: Id[], overrides: Partial<Wear> = {}): Wear {
  counter += 1;
  return {
    id: `wear-${counter}`,
    wornOn,
    itemIds,
    source: 'manual',
    photoKey: null,
    createdAt: `${wornOn}T08:00:00.000Z`,
    ...overrides,
  };
}

export function makeWeather(overrides: Partial<Weather> = {}): Weather {
  return {
    temperatureC: 12,
    apparentC: 12,
    windKmh: 5,
    precipitationProbability: 0,
    condition: 'clear',
    minC: 8,
    maxC: 15,
    ...overrides,
  };
}
