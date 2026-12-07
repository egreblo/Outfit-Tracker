/**
 * Kuke za ormar i nošenja: dohvat (React Query) + izvedeni podaci iz domene.
 *
 * Ovo je "aplikacijski sloj": spaja portove (baza) s domenskom logikom (statistika),
 * a ekranima daje gotove podatke. Ekrani ne znaju odakle podaci dolaze.
 */
import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { computeItemStats, toDay, type ArchiveReason, type DayString, type Id, type Item, type NewItem, type NewWear, type Wear } from '@/domain';
import { keys } from './keys';
import { useServices } from './services';

const NO_ITEMS: Item[] = [];
const NO_WEARS: Wear[] = [];

export function useItems() {
  const { items } = useServices();
  return useQuery({ queryKey: keys.items, queryFn: () => items.list() });
}

export function useItem(id: Id | undefined) {
  const { items } = useServices();
  return useQuery({ queryKey: keys.item(id ?? ''), queryFn: () => items.get(id as Id), enabled: Boolean(id) });
}

export function useWears() {
  const { wears } = useServices();
  return useQuery({ queryKey: keys.wears, queryFn: () => wears.list() });
}

/** Današnji kalendarski dan (lokalno vrijeme korisnika). */
export function useToday(): DayString {
  return toDay(new Date());
}

/** Ormar + nošenja + izračunata statistika, spremno za ekrane. */
export function useWardrobe() {
  const itemsQuery = useItems();
  const wearsQuery = useWears();
  const today = useToday();
  const items = itemsQuery.data ?? NO_ITEMS;
  const wears = wearsQuery.data ?? NO_WEARS;
  const stats = useMemo(() => computeItemStats(items, wears, today), [items, wears, today]);
  return {
    items,
    wears,
    stats,
    today,
    isLoading: itemsQuery.isLoading || wearsQuery.isLoading,
    error: itemsQuery.error ?? wearsQuery.error,
  };
}

/**
 * Adresa slike komada (null ako je nema). Kad se ključ promijeni (npr. nakon uređivanja slike), prijašnja slika
 * ostaje prikazana dok se nova ne učita, pa slika ne "zatreperi" na prazno.
 */
export function useImageUrl(key: string | null | undefined) {
  const { images } = useServices();
  return useQuery({
    queryKey: keys.image(key ?? null),
    queryFn: () => images.getUrl(key as string),
    enabled: Boolean(key),
    staleTime: 30 * 60 * 1000,
    placeholderData: (previous) => (key ? previous : undefined),
  });
}

export interface SaveItemInput {
  /** Ako je zadano, ažurira se postojeći predmet; inače se stvara novi. */
  id?: Id;
  values: NewItem;
  /** Nova slika (već obrađena). */
  photo?: Blob | null;
  /** Ključ stare slike koju treba obrisati kad se zamijeni novom. */
  previousPhotoKey?: string | null;
}

export function useSaveItem() {
  const { items, images } = useServices();
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, values, photo, previousPhotoKey }: SaveItemInput) => {
      let photoKey = values.photoKey;
      if (photo) {
        photoKey = `${crypto.randomUUID()}.webp`;
        await images.put(photoKey, photo);
      }
      const payload: NewItem = { ...values, photoKey };
      const saved = id ? await items.update(id, payload) : await items.create(payload);
      // Stara slika (zamijenjena ili uklonjena) se briše da ne ostane "siroče" u pohrani.
      if (previousPhotoKey && previousPhotoKey !== photoKey) void images.remove(previousPhotoKey).catch(() => undefined);
      return saved;
    },
    onSuccess: () => client.invalidateQueries({ queryKey: keys.items }),
  });
}

export function useArchiveItem() {
  const { items } = useServices();
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: Id; reason: ArchiveReason }) => items.archive(id, reason),
    onSuccess: () => client.invalidateQueries({ queryKey: keys.items }),
  });
}

export function useRemoveItem() {
  const { items } = useServices();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: Id) => items.remove(id),
    onSuccess: () => Promise.all([client.invalidateQueries({ queryKey: keys.items }), client.invalidateQueries({ queryKey: keys.wears })]),
  });
}

export interface LogWearInput extends NewWear {
  /** Slika outfita koju treba spremiti uz nošenje (već smanjena). Ne zadaje se kad se slika ne čuva. */
  photo?: Blob | null;
}

export function useLogWear() {
  const { wears, images } = useServices();
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ photo, ...wear }: LogWearInput) => {
      let photoKey = wear.photoKey;
      if (photo) {
        photoKey = `${crypto.randomUUID()}.webp`;
        await images.put(photoKey, photo);
      }
      return wears.log({ ...wear, photoKey });
    },
    onSuccess: () => client.invalidateQueries({ queryKey: keys.wears }),
  });
}
