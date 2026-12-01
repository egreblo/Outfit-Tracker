/**
 * Geometrija siluete: kako omjer duljine nogu i trupa mijenja oblik tijela.
 *
 * Koordinatni sustav figure: središte x = 64, ramena y = 64, međunožje y = 200,
 * gležnjevi y = 362. Omjer (-100…+100) skalira trup i noge u suprotnim smjerovima
 * tako da ukupna visina ostaje (gotovo) ista — mijenjaju se samo proporcije.
 */
export interface Proportions {
  /** SVG transform za trup i ruke (+ odjeću na tijelu). */
  upper: string;
  /** SVG transform za noge. */
  lower: string;
  /** SVG transform za cipele (samo pomak, bez razvlačenja). */
  shoes: string;
  /** Gdje počinju hlače i koliko su visoke (u prostoru figure). */
  pantsY: number;
  pantsH: number;
  ankleY: number;
}

const SHOULDER_Y = 64;
const CROTCH_Y = 200;
const ANKLE_Y = 362;
const WAIST_OFFSET = 90; // hlače počinju 90 jedinica ispod ramena

export function proportions(legTorsoRatio: number): Proportions {
  const p = Math.max(-1, Math.min(1, legTorsoRatio / 100));
  const torsoScale = 1 - 0.12 * p;
  const legScale = 1 + 0.1 * p;
  const crotchY = SHOULDER_Y + (CROTCH_Y - SHOULDER_Y) * torsoScale;
  const ankleY = crotchY + (ANKLE_Y - CROTCH_Y) * legScale;
  const pantsY = SHOULDER_Y + WAIST_OFFSET * torsoScale;
  return {
    upper: `translate(0 ${SHOULDER_Y}) scale(1 ${torsoScale.toFixed(4)}) translate(0 -${SHOULDER_Y})`,
    lower: `translate(0 ${crotchY.toFixed(2)}) scale(1 ${legScale.toFixed(4)}) translate(0 -${CROTCH_Y})`,
    shoes: `translate(0 ${(ankleY - ANKLE_Y).toFixed(2)})`,
    pantsY,
    pantsH: ankleY + 2 - pantsY,
    ankleY,
  };
}
