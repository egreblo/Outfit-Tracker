/**
 * Što se pita model koji procjenjuje vrstu komada sa slike: koji je to model i kako se svaka
 * vrsta opisuje riječima. To je jedino mjesto koje se mijenja kad se želi drukčija procjena.
 *
 * Kako radi: model (CLIP) slici i rečenicama pridruži "otiske" (vektore brojeva). Što su dva otiska
 * sličnija, to se slika i rečenica bolje slažu. Otisci rečenica ispod izračunani su unaprijed
 * (`npm run kind-embeddings` -> kindEmbeddings.json), pa aplikacija u pregledniku preuzima samo
 * mali model za slike (~11 MB).
 *
 * Mijenjaš opise ili model? Pokreni `npm run kind-embeddings`. Ako to zaboraviš, test
 * `kindEmbeddings.test.ts` javlja da su otisci zastarjeli.
 *
 * Datoteku čita i skripta u Nodeu (scripts/kindEmbeddings.mjs), pa smije sadržavati samo
 * jednostavan TypeScript (tipovi, bez enum-a) i nikakve uvoze osim tipova.
 *
 * Licenca: model MobileCLIP (Apple) ima licencu označenu kao "other" (istraživanje i nekomercijalna
 * upotreba). Za komercijalni proizvod zamijeni KIND_MODEL_ID, npr. s "Xenova/clip-vit-base-patch32" (MIT, ~85 MB).
 */
import type { GarmentKind } from '@/domain';

/** Model s Hugging Face-a; koriste se njegov model za slike (u aplikaciji) i za tekst (samo u skripti). */
export const KIND_MODEL_ID = 'Xenova/mobileclip_s0';

/**
 * Svaki opis dobiva ovaj početak. Komad se prije procjene izrezuje iz pozadine i stavlja na ravnu
 * podlogu, što izgleda kao fotografija proizvoda, a taj je početak na probnim slikama bio najtočniji.
 */
export const KIND_PROMPT_PREFIX = 'a product photo of ';

/**
 * Opisi vrsta (CLIP razumije engleski). Više opisa po vrsti pokriva različite izglede
 * (npr. "cipele" su i mokasine i sandale). TypeScript traži opise za svaku vrstu.
 */
export const KIND_DESCRIPTIONS: Record<GarmentKind, readonly string[]> = {
  cap: ['a baseball cap', 'a cap with a visor'],
  hat: ['a winter knit hat', 'a beanie', 'a brimmed hat', 'a bucket hat'],
  scarf: ['a scarf', 'a knitted scarf', 'a shawl'],
  undershirt: ['a tank top', 'a sleeveless undershirt', 'a camisole'],
  tshirt: ['a t-shirt', 'a short sleeve t-shirt', 'a long sleeve t-shirt'],
  shirt: ['a button-up shirt', 'a collared dress shirt', 'a flannel shirt', 'a blouse'],
  sweater: ['a knitted sweater', 'a wool jumper', 'a cardigan'],
  hoodie: ['a hoodie', 'a hooded sweatshirt', 'a sweatshirt'],
  vest: ['a vest', 'a sleeveless puffer vest', 'a waistcoat'],
  jacket: ['a jacket', 'a denim jacket', 'a bomber jacket', 'a leather jacket'],
  coat: ['a long winter coat', 'a trench coat', 'a parka'],
  dress: ['a dress', 'a summer dress', 'a long dress'],
  belt: ['a leather belt', 'a belt with a buckle'],
  trousers: ['a pair of trousers', 'a pair of chino pants', 'a pair of sweatpants', 'a pair of cargo pants'],
  jeans: ['a pair of jeans', 'a pair of blue denim jeans', 'a pair of black jeans'],
  shorts: ['a pair of shorts', 'a pair of denim shorts', 'a pair of sports shorts'],
  skirt: ['a skirt', 'a pleated skirt', 'a denim skirt'],
  sneakers: ['a pair of sneakers', 'a pair of running shoes', 'a pair of trainers'],
  boots: ['a pair of boots', 'a pair of ankle boots', 'a pair of hiking boots'],
  shoes: ['a pair of leather shoes', 'a pair of loafers', 'a pair of sandals', 'a pair of high heels', 'a pair of ballet flats'],
};

/** Rečenice koje se šalju tekstualnom modelu za jednu vrstu. */
export function kindPrompts(kind: GarmentKind): string[] {
  return KIND_DESCRIPTIONS[kind].map((description) => `${KIND_PROMPT_PREFIX}${description}`);
}

/**
 * Kratki otisak svega što utječe na vektore (model + rečenice). Sprema se uz vektore, pa test
 * može otkriti da su zastarjeli. (FNV-1a: čitljivo i bez ovisnosti, ne treba biti kriptografski.)
 */
export function promptsFingerprint(): string {
  const text = JSON.stringify([KIND_MODEL_ID, KIND_PROMPT_PREFIX, KIND_DESCRIPTIONS]);
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}
