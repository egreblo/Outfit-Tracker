/**
 * Izračunava "otiske" (vektore) rečenica kojima se opisuju vrste odjeće i sprema ih u
 * src/services/vision/kindEmbeddings.json. Što i zašto: vidi src/services/vision/kindModel.ts.
 *
 * Pokretanje (nakon izmjene opisa ili modela u kindModel.ts):
 *   npm run kind-embeddings
 *
 * Pri prvom pokretanju preuzima tekstualni dio modela (~160 MB) s Hugging Face-a i sprema ga u
 * node_modules/@huggingface/transformers/.cache; kasnije radi iz keša. Aplikacija taj dio NE
 * preuzima, korisnik dobiva samo mali model za slike.
 */
import fs from 'node:fs';
import { AutoTokenizer, CLIPTextModelWithProjection } from '@huggingface/transformers';
import { KIND_DESCRIPTIONS, KIND_MODEL_ID, kindPrompts, promptsFingerprint } from '../src/services/vision/kindModel.ts';

const OUTPUT = new URL('../src/services/vision/kindEmbeddings.json', import.meta.url);
/** Zaokruživanje na 3 decimale: za usporedbu je dovoljno, a datoteka ostaje manja. */
const PRECISION = 1000;

console.log(`Model: ${KIND_MODEL_ID}`);
const tokenizer = await AutoTokenizer.from_pretrained(KIND_MODEL_ID);
const model = await CLIPTextModelWithProjection.from_pretrained(KIND_MODEL_ID, { dtype: 'fp32' });

const vectors = {};
for (const kind of Object.keys(KIND_DESCRIPTIONS)) {
  const inputs = tokenizer(kindPrompts(kind), { padding: 'max_length', truncation: true });
  const { text_embeds } = await model(inputs);
  vectors[kind] = text_embeds
    .normalize()
    .tolist()
    .map((vector) => vector.map((x) => Math.round(x * PRECISION) / PRECISION));
  console.log(`  ${kind.padEnd(11)} ${vectors[kind].length} opisa`);
}

// Svaki vektor u svom retku, da razlike u gitu budu pregledne.
const body = Object.entries(vectors)
  .map(([kind, list]) => `    ${JSON.stringify(kind)}: [\n${list.map((v) => `      [${v.join(',')}]`).join(',\n')}\n    ]`)
  .join(',\n');
const text = `{\n  "model": ${JSON.stringify(KIND_MODEL_ID)},\n  "fingerprint": ${JSON.stringify(promptsFingerprint())},\n  "vectors": {\n${body}\n  }\n}\n`;
fs.writeFileSync(OUTPUT, text);
console.log(`Spremljeno: src/services/vision/kindEmbeddings.json (${(text.length / 1024).toFixed(0)} kB)`);
