/**
 * Entiteti aplikacije — oblik podataka koji teče kroz sve slojeve.
 * Čisti TypeScript: bez Reacta, baze i mreže.
 */
import type { DayString } from './dates';
import type {
  ArchiveReason,
  ColorName,
  Condition,
  Fit,
  Gender,
  GarmentKind,
  Layer,
  Season,
  StyleVariant,
  TempBand,
  WearSource,
  Zone,
} from './vocabulary';

export type Id = string;

export interface ColorRef {
  name: ColorName;
  hex: string;
}

/** Odjevni predmet u ormaru. */
export interface Item {
  id: Id;
  name: string;
  kind: GarmentKind;
  /** Izvedeno iz vrste (catalog.ts), ali spremljeno radi jednostavnih upita. */
  zone: Zone;
  /** Samo za zonu "body": podmajica / majica / džemper / jakna. */
  layer: Layer | null;
  styleVariant: StyleVariant;
  color: ColorRef;
  seasons: Season[];
  tempBands: TempBand[];
  waterproof: boolean;
  fit: Fit | null;
  size: string | null;
  brand: string | null;
  material: string | null;
  condition: Condition;
  priceCents: number | null;
  purchasedOn: DayString | null;
  store: string | null;
  notes: string | null;
  /** Ključ slike u ImageStore. null = bez slike (prikazuje se ilustracija u boji). */
  photoKey: string | null;
  archivedAt: string | null;
  archiveReason: ArchiveReason | null;
  createdAt: string;
  updatedAt: string;
}

/** Podaci potrebni za stvaranje predmeta (ostalo puni baza). */
export type NewItem = Omit<Item, 'id' | 'createdAt' | 'updatedAt' | 'archivedAt' | 'archiveReason'>;
export type ItemPatch = Partial<NewItem>;

/** Jedno nošenje: koji su predmeti nošeni na koji dan. */
export interface Wear {
  id: Id;
  wornOn: DayString;
  itemIds: Id[];
  source: WearSource;
  /** Slika outfita (ako ju korisnik čuva). */
  photoKey: string | null;
  createdAt: string;
}
export type NewWear = Omit<Wear, 'id' | 'createdAt'>;

export interface Profile {
  displayName: string;
  gender: Gender;
  heightCm: number | null;
  birthDate: DayString | null;
  city: string;
  latitude: number | null;
  longitude: number | null;
  /** -100 (kraće noge) … 0 (prosječno) … +100 (duže noge). Utječe na izgled siluete. */
  legTorsoRatio: number;
  /** "HH:MM" ili null (bez podsjetnika). */
  reminderTime: string | null;
  keepOutfitPhotos: boolean;
}

/** Početne vrijednosti profila (Zagreb kao zadani grad za prognozu). */
export const DEFAULT_PROFILE: Profile = {
  displayName: '',
  gender: 'female',
  heightCm: null,
  birthDate: null,
  city: 'Zagreb',
  latitude: 45.815,
  longitude: 15.9819,
  legTorsoRatio: 0,
  reminderTime: '07:30',
  keepOutfitPhotos: true,
};

export type WeatherCondition = 'clear' | 'cloudy' | 'fog' | 'drizzle' | 'rain' | 'snow' | 'storm';

export interface Weather {
  temperatureC: number;
  /** Osjet temperature — po njemu se biraju odjevni slojevi. */
  apparentC: number;
  windKmh: number;
  /** 0–100 */
  precipitationProbability: number;
  condition: WeatherCondition;
  minC: number;
  maxC: number;
}

export interface GeoPlace {
  name: string;
  country: string;
  latitude: number;
  longitude: number;
}

export interface Session {
  userId: Id;
  email: string;
}
