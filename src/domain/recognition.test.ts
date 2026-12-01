import { describe, expect, it } from 'vitest';
import { PALETTE } from './colors';
import { MIN_PART_AREA, SURE_MAX_DISTANCE, itemsForPart, mergeSimilarColors, rankItems, suggestOutfit, type DetectedPart, type RegionColor } from './recognition';
import { makeItem } from './testing';

const wardrobe = () => [
  makeItem({ kind: 'tshirt', color: 'white' }),
  makeItem({ kind: 'jacket', color: 'black' }),
  makeItem({ kind: 'undershirt', color: 'white' }),
  makeItem({ kind: 'dress', color: 'red' }),
  makeItem({ kind: 'jeans', color: 'blue' }),
  makeItem({ kind: 'jeans', color: 'black' }),
  makeItem({ kind: 'skirt', color: 'beige' }),
  makeItem({ kind: 'sneakers', color: 'white' }),
  makeItem({ kind: 'boots', color: 'black' }),
  makeItem({ kind: 'cap', color: 'green' }),
  makeItem({ kind: 'scarf', color: 'gray' }),
  makeItem({ kind: 'belt', color: 'brown' }),
];

const solid = (hex: string): RegionColor[] => [{ hex, share: 1 }];
const detected = (part: DetectedPart['part'], hex: string, area = 0.1): DetectedPart => ({ part, area, colors: solid(hex) });

describe('recognition', () => {
  it('itemsForPart: svaki dio uzima samo odgovarajuće komade', () => {
    const items = wardrobe();
    const kinds = (part: DetectedPart['part']) => itemsForPart(part, items).map((i) => i.kind).sort();
    expect(kinds('upper')).toEqual(['jacket', 'tshirt']); // bez podmajice i haljine
    expect(kinds('dress')).toEqual(['dress']);
    expect(kinds('pants')).toEqual(['jeans', 'jeans']); // bez suknje
    expect(kinds('skirt')).toEqual(['skirt']);
    expect(kinds('shoes')).toEqual(['boots', 'sneakers']);
    expect(kinds('hat')).toEqual(['cap']);
    expect(kinds('scarf')).toEqual(['scarf']);
    expect(kinds('belt')).toEqual(['belt']);
  });

  it('rankItems: najsličnija boja je prva', () => {
    const items = wardrobe();
    const ranked = rankItems('pants', solid(PALETTE.black), items);
    expect(ranked[0]?.item.color.name).toBe('black');
    expect(ranked[1]?.item.color.name).toBe('blue');
    expect(ranked[0]?.distance).toBeLessThan(ranked[1]?.distance ?? 0);
  });

  it('rankItems: komad se uspoređuje sa svim nijansama dijela (sjene), rjeđa nijansa vrijedi nešto manje', () => {
    const lightGray = makeItem({ kind: 'tshirt', color: 'gray' });
    const black = makeItem({ kind: 'tshirt', color: 'black' });
    // dio je pretežno crn, a manjim dijelom svijetlo siv (npr. odsjaj): crna majica ipak vodi
    const region: RegionColor[] = [
      { hex: PALETTE.black, share: 0.7 },
      { hex: PALETTE.gray, share: 0.3 },
    ];
    const ranked = rankItems('upper', region, [lightGray, black]);
    expect(ranked.map((r) => r.item.id)).toEqual([black.id, lightGray.id]);
    // ali siva majica se i dalje vidi kao dobar drugi kandidat (bliža je od npr. bijele)
    const white = makeItem({ kind: 'tshirt', color: 'white' });
    expect(rankItems('upper', region, [white, lightGray]).map((r) => r.item.id)).toEqual([lightGray.id, white.id]);
  });

  it('mergeSimilarColors: sjene iste tkanine postaju jedna boja, različite boje ostaju', () => {
    // tamnosiva majica snimljena u tri nijanse (kao na stvarnoj slici)
    const shades: RegionColor[] = [
      { hex: '#46454A', share: 0.4 },
      { hex: '#232327', share: 0.33 },
      { hex: '#6C6B72', share: 0.27 },
    ];
    const merged = mergeSimilarColors(shades);
    expect(merged.length).toBeLessThan(shades.length);
    expect(merged.reduce((sum, c) => sum + c.share, 0)).toBeCloseTo(1, 5);
    expect(merged[0]?.share).toBeGreaterThanOrEqual(0.7);

    const distinct = mergeSimilarColors([{ hex: PALETTE.white, share: 0.6 }, { hex: PALETTE.black, share: 0.4 }]);
    expect(distinct.map((c) => c.hex)).toEqual([PALETTE.white, PALETTE.black]);
  });

  it('rankItems: lažna tamna mrlja uz bijelu cipelu ne smije odnijeti pobjedu bijelim tenisicama', () => {
    // dio "obuća": pretežno bijelo, ali model je uhvatio i dio gume automobila (crno) i sivo
    const region: RegionColor[] = [
      { hex: '#E8E5E9', share: 0.46 },
      { hex: '#25262A', share: 0.3 },
      { hex: '#827C87', share: 0.24 },
    ];
    const white = makeItem({ kind: 'sneakers', color: 'white' });
    const black = makeItem({ kind: 'sneakers', color: 'black' });
    expect(rankItems('shoes', region, [black, white]).map((r) => r.item.id)).toEqual([white.id, black.id]);
  });

  it('rankItems: dio bez boja nema poredak', () => {
    expect(rankItems('upper', [], wardrobe())).toEqual([]);
  });

  it('rankItems: kod jednako sličnih ispred je onaj koji se češće nosi', () => {
    const a = makeItem({ kind: 'tshirt', color: 'white' });
    const b = makeItem({ kind: 'tshirt', color: 'white' });
    const counts = new Map([[a.id, 2], [b.id, 9]]);
    expect(rankItems('upper', solid(PALETTE.white), [a, b], counts)[0]?.item.id).toBe(b.id);
    expect(rankItems('upper', solid(PALETTE.white), [a, b])).toHaveLength(2);
  });

  it('suggestOutfit: redoslijed od glave do stopala i sigurni prijedlozi', () => {
    const suggestions = suggestOutfit(
      [detected('shoes', PALETTE.white), detected('pants', PALETTE.black), detected('upper', PALETTE.white), detected('hat', PALETTE.green)],
      wardrobe(),
    );
    expect(suggestions.map((s) => s.part)).toEqual(['hat', 'upper', 'pants', 'shoes']);
    // kapa i obuća imaju jedan odnosno dva jasno različita kandidata
    expect(suggestions.find((s) => s.part === 'hat')?.sure).toBe(true);
    expect(suggestions.find((s) => s.part === 'shoes')?.candidates[0]?.item.kind).toBe('sneakers');
    expect(suggestions.find((s) => s.part === 'pants')?.candidates[0]?.item.color.name).toBe('black');
  });

  it('suggestOutfit: dva jednaka kandidata nisu sigurna, jedan pogrešne boje također ne', () => {
    const twins = [makeItem({ kind: 'tshirt', color: 'white' }), makeItem({ kind: 'tshirt', color: 'white' })];
    const [twin] = suggestOutfit([detected('upper', PALETTE.white)], twins);
    expect(twin?.sure).toBe(false);

    const [wrong] = suggestOutfit([detected('upper', PALETTE.red)], [makeItem({ kind: 'tshirt', color: 'blue' })]);
    expect(wrong?.candidates[0]?.distance).toBeGreaterThan(SURE_MAX_DISTANCE);
    expect(wrong?.sure).toBe(false);
  });

  it('suggestOutfit: dio bez ijednog komada u ormaru nema kandidata', () => {
    const [belt] = suggestOutfit([detected('belt', PALETTE.brown)], [makeItem({ kind: 'tshirt' })]);
    expect(belt).toMatchObject({ part: 'belt', candidates: [], sure: false });
  });

  it('suggestOutfit: sitni dijelovi (šum) i dijelovi bez boje se izbacuju', () => {
    const noise = detected('hat', PALETTE.green, MIN_PART_AREA / 2);
    const colorless: DetectedPart = { part: 'scarf', area: 0.2, colors: [] };
    expect(suggestOutfit([noise, colorless], wardrobe())).toEqual([]);
  });
});
