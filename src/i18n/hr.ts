/**
 * Hrvatski nazivi pojmova (vrste odjeće, boje, zone…).
 *
 * Svaka mapa je tipizirana prema rječniku iz domene (Record<...>), pa TypeScript
 * javi grešku ako dodaš novu vrijednost u domain/vocabulary.ts, a ovdje nedostaje
 * prijevod. Tekstovi samih ekrana nalaze se u ekranima (src/features).
 */
import type {
  ArchiveReason,
  ColorName,
  Condition,
  Fit,
  Gender,
  GarmentKind,
  GarmentPart,
  KindCategoryId,
  Season,
  SlotId,
  StyleVariant,
  TempBand,
  WeatherAdvice,
  WeatherCondition,
  Zone,
} from '@/domain';

export const zoneLabel: Record<Zone, string> = {
  head: 'Glava',
  neck: 'Vrat',
  body: 'Tijelo',
  waist: 'Struk',
  legs: 'Hlače',
  feet: 'Stopala',
};

export const slotLabel: Record<SlotId, string> = {
  head: 'Glava',
  neck: 'Vrat',
  outer: 'Jakna',
  mid: 'Džemper / vesta',
  base: 'Gornji dio',
  under: 'Podmajica',
  waist: 'Struk',
  legs: 'Donji dio',
  feet: 'Obuća',
};

export const kindLabel: Record<GarmentKind, string> = {
  cap: 'Kapa',
  hat: 'Šešir',
  scarf: 'Šal',
  undershirt: 'Podmajica',
  tshirt: 'Majica',
  shirt: 'Košulja',
  sweater: 'Džemper',
  hoodie: 'Hoodica',
  vest: 'Vesta',
  jacket: 'Jakna',
  coat: 'Kaput',
  dress: 'Haljina',
  belt: 'Remen',
  trousers: 'Hlače',
  jeans: 'Traperice',
  shorts: 'Kratke hlače',
  skirt: 'Suknja',
  sneakers: 'Tenisice',
  boots: 'Čizme',
  shoes: 'Cipele',
};

export const kindCategoryLabel: Record<KindCategoryId, string> = {
  top: 'Gornji dio',
  outer: 'Jakna',
  dress: 'Haljina',
  bottom: 'Donji dio',
  shoes: 'Obuća',
  accessory: 'Dodatak',
};

/** Dijelovi outfita koje prepoznaje model (naziv i pitanje kad prepoznavanje nije sigurno). */
export const partLabel: Record<GarmentPart, string> = {
  hat: 'Kapa',
  scarf: 'Šal',
  upper: 'Gornji dio',
  dress: 'Haljina',
  belt: 'Remen',
  skirt: 'Suknja',
  pants: 'Donji dio',
  shoes: 'Obuća',
};

export const partQuestion: Record<GarmentPart, string> = {
  hat: 'Koja je ovo kapa?',
  scarf: 'Koji je ovo šal?',
  upper: 'Koji je ovo gornji dio?',
  dress: 'Koja je ovo haljina?',
  belt: 'Koji je ovo remen?',
  skirt: 'Koja je ovo suknja?',
  pants: 'Koje su ovo hlače?',
  shoes: 'Koja je ovo obuća?',
};

export const styleLabel: Record<StyleVariant, string> = {
  cap: 'Kapa',
  hat: 'Šešir',
  scarf: 'Šal',
  'tee-short': 'Kratki rukav',
  'tee-long': 'Dugi rukav',
  tank: 'Bez rukava',
  shirt: 'Košulja',
  sweater: 'Džemper',
  hoodie: 'Hoodica',
  vest: 'Vesta',
  jacket: 'Jakna',
  coat: 'Kaput',
  dress: 'Haljina',
  belt: 'Remen',
  'pants-straight': 'Ravne',
  shorts: 'Kratke',
  skirt: 'Suknja',
  sneakers: 'Tenisice',
  boots: 'Čizme',
  shoes: 'Cipele',
};

export const colorLabel: Record<ColorName, string> = {
  white: 'Bijela',
  black: 'Crna',
  gray: 'Siva',
  beige: 'Bež',
  brown: 'Smeđa',
  red: 'Crvena',
  pink: 'Ružičasta',
  yellow: 'Žuta',
  green: 'Zelena',
  lightblue: 'Svijetloplava',
  blue: 'Plava',
  purple: 'Ljubičasta',
};

export const seasonLabel: Record<Season, string> = {
  spring: 'Proljeće',
  summer: 'Ljeto',
  autumn: 'Jesen',
  winter: 'Zima',
};

export const tempBandLabel: Record<TempBand, string> = {
  cold: 'Hladno',
  cool: 'Svježe',
  warm: 'Toplo',
  hot: 'Vruće',
};

export const tempBandRange: Record<TempBand, string> = {
  cold: 'do 8°',
  cool: '8–16°',
  warm: '16–24°',
  hot: '24°+',
};

export const fitLabel: Record<Fit, string> = { slim: 'Uski', regular: 'Regularni', oversized: 'Oversized' };
export const conditionLabel: Record<Condition, string> = { new: 'Novo', used: 'Rabljeno', gift: 'Poklon' };
export const genderLabel: Record<Gender, string> = { female: 'Žensko', male: 'Muško' };

export const weatherLabel: Record<WeatherCondition, string> = {
  clear: 'Vedro',
  cloudy: 'Oblačno',
  fog: 'Magla',
  drizzle: 'Rosulja',
  rain: 'Kišovito',
  snow: 'Snijeg',
  storm: 'Grmljavina',
};

export const adviceLabel: Record<keyof WeatherAdvice, string> = {
  warmJacket: 'Topla jakna',
  longSleeves: 'Dugi rukavi',
  longTrousers: 'Duge hlače',
  closedShoes: 'Zatvorena obuća',
  scarf: 'Šal',
  rainProtection: 'Za kišu',
};

export const archiveReasonLabel: Record<ArchiveReason, string> = {
  donated: 'Donirano',
  sold: 'Prodano',
  discarded: 'Bačeno',
  lost: 'Izgubljeno',
};
