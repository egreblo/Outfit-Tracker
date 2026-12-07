/**
 * PORTOVI — sučelja prema vanjskom svijetu (baza, pohrana, mreža, ML).
 *
 * Domena i UI znaju samo za ova sučelja. Stvarne implementacije ("adapteri")
 * žive u src/data (Supabase, lokalna baza) i src/services (prognoza, ML), a
 * sastavlja ih src/app/container.ts. Zahvaljujući tome:
 *   - lako je zamijeniti bazu ili uslugu (npr. drugi API za prognozu),
 *   - aplikacija radi i bez Supabasea (demo način),
 *   - testovi mogu koristiti lažne implementacije.
 */
import type { DayString } from './dates';
import type { KindGuess } from './kindGuess';
import type { DetectedPart } from './recognition';
import type { GeoPlace, Id, Item, ItemPatch, NewItem, NewWear, Profile, Session, Weather, Wear } from './types';
import type { ArchiveReason, ColorName } from './vocabulary';

export interface ItemRepository {
  /** Aktivni (nearhivirani) predmeti. */
  list(): Promise<Item[]>;
  get(id: Id): Promise<Item | null>;
  create(input: NewItem): Promise<Item>;
  update(id: Id, patch: ItemPatch): Promise<Item>;
  /** Arhivira predmet (donirano, prodano…) — nestaje iz ormara, ali ostaje povijest nošenja. */
  archive(id: Id, reason: ArchiveReason): Promise<void>;
  remove(id: Id): Promise<void>;
}

export interface WearRepository {
  /** Sva nošenja u rasponu (uključivo); bez raspona vraća sva. */
  list(range?: { from?: DayString; to?: DayString }): Promise<Wear[]>;
  log(input: NewWear): Promise<Wear>;
  remove(id: Id): Promise<void>;
}

export interface ProfileRepository {
  /** Profil prijavljenog korisnika (stvara zadani ako ne postoji). */
  get(): Promise<Profile>;
  save(patch: Partial<Profile>): Promise<Profile>;
}

/** Pohrana slika (izrezi komada, slike outfita). */
export interface ImageStore {
  put(key: string, blob: Blob): Promise<void>;
  /** Adresa kojom se slika može prikazati (object URL ili potpisana adresa); null ako ne postoji. */
  getUrl(key: string): Promise<string | null>;
  remove(key: string): Promise<void>;
}

export interface WeatherProvider {
  forecast(latitude: number, longitude: number): Promise<Weather>;
  searchPlace(query: string): Promise<GeoPlace[]>;
}

export interface ColorSample {
  hex: string;
  name: ColorName;
}

/** Dio odjeće prepoznat na slici osobe, s isječkom (izrezan, prozirna pozadina) za prikaz. */
export interface DetectedGarment extends DetectedPart {
  crop: Blob;
}

/** Rezultat prepoznavanja: slika koja je analizirana (smanjena, uspravna) i dijelovi odjeće na njoj. */
export interface GarmentDetection {
  photo: Blob;
  garments: DetectedGarment[];
}

/** Obrada slika pomoću strojnog učenja (radi u pregledniku). */
export interface VisionService {
  /** Uklanja pozadinu. Ako obrada ne uspije, vraća izvornu sliku (spremanje komada nikad ne smije pasti). */
  removeBackground(image: Blob, onProgress?: (percent: number) => void): Promise<Blob>;
  dominantColor(image: Blob): Promise<ColorSample>;
  /**
   * Procjenjuje vrstu komada sa slike (najvjerojatnija prva). Procjena je pomoć, a ne uvjet: ako ne uspije
   * (nema mreže za preuzimanje modela…), vraća prazan popis i ne baca grešku.
   */
  guessKinds(image: Blob, onProgress?: (percent: number) => void): Promise<KindGuess[]>;
  /** Smanjena sličica za prikaz u popisima (dulja stranica najviše `maxSide`). */
  thumbnail(image: Blob, maxSide: number): Promise<Blob>;
  /** Prepoznaje dijelove odjeće na slici osobe. Za razliku od uklanjanja pozadine, greška se prijavljuje. */
  detectGarments(photo: Blob, onProgress?: (percent: number) => void): Promise<GarmentDetection>;
}

export interface AuthService {
  getSession(): Promise<Session | null>;
  /** Poziva callback pri prijavi/odjavi. Vraća funkciju za odjavu s pretplate. */
  onChange(callback: (session: Session | null) => void): () => void;
  signIn(email: string, password: string): Promise<void>;
  signUp(email: string, password: string): Promise<{ needsEmailConfirmation: boolean }>;
  signOut(): Promise<void>;
}

/** Sve što aplikacija treba izvana — to jedno sučelje prolazi kroz React kontekst. */
export interface Services {
  items: ItemRepository;
  wears: WearRepository;
  profile: ProfileRepository;
  images: ImageStore;
  weather: WeatherProvider;
  vision: VisionService;
  auth: AuthService;
  /** "supabase" = prava baza, "demo" = lokalni podaci na ovom uređaju. */
  mode: 'supabase' | 'demo';
}
