import { describe, expect, it } from 'vitest';
import { PALETTE, suggestOutfit, type DetectedPart } from '@/domain';
import { makeItem } from '@/domain/testing';
import { addManual, buildEntries, chooseItem, finalItemIds, removeEntry, scoreEntries, sumScores, visibleEntries } from './outfit';

const jeansBlack = makeItem({ kind: 'jeans', color: 'black' });
const jeansBlue = makeItem({ kind: 'jeans', color: 'blue' });
const teeWhite = makeItem({ kind: 'tshirt', color: 'white' });
const jacket = makeItem({ kind: 'jacket', color: 'black' });
const items = [jeansBlack, jeansBlue, teeWhite, jacket];

const part = (name: DetectedPart['part'], hex: string): DetectedPart => ({ part: name, area: 0.1, colors: [{ hex, share: 1 }] });
const entriesFor = (...parts: DetectedPart[]) => buildEntries(suggestOutfit(parts, items), new Map());

describe('outfit', () => {
  it('buildEntries predlaže najsličniji komad za svaki dio', () => {
    const entries = entriesFor(part('upper', PALETTE.white), part('pants', PALETTE.black));
    expect(entries.map((e) => [e.part, e.chosenId])).toEqual([
      ['upper', teeWhite.id],
      ['pants', jeansBlack.id],
    ]);
    expect(entries.every((e) => e.predictedId === e.chosenId && !e.dismissed)).toBe(true);
  });

  it('chooseItem mijenja odabir i potvrđuje redak', () => {
    const entries = entriesFor(part('pants', PALETTE.black));
    const changed = chooseItem(entries, 'pants', jeansBlue.id);
    expect(changed[0]).toMatchObject({ chosenId: jeansBlue.id, predictedId: jeansBlack.id, sure: true });
  });

  it('removeEntry: prepoznati redak ostaje zabilježen, ručno dodani nestaje', () => {
    const entries = addManual(entriesFor(part('pants', PALETTE.black)), jacket.id);
    expect(entries).toHaveLength(2);

    const without = removeEntry(removeEntry(entries, 'pants'), `ručno-${jacket.id}`);
    expect(without).toHaveLength(1);
    expect(without[0]).toMatchObject({ key: 'pants', dismissed: true, chosenId: null });
    expect(visibleEntries(without)).toEqual([]);
    expect(finalItemIds(without)).toEqual([]);
  });

  it('addManual ne dodaje komad koji je već u outfitu', () => {
    const entries = entriesFor(part('pants', PALETTE.black));
    expect(addManual(entries, jeansBlack.id)).toHaveLength(1);
    expect(addManual(addManual(entries, jacket.id), jacket.id)).toHaveLength(2);
  });

  it('finalItemIds nema ponavljanja', () => {
    const entries = chooseItem(addManual(entriesFor(part('pants', PALETTE.black)), teeWhite.id), 'pants', jeansBlack.id);
    expect(finalItemIds(entries)).toEqual([jeansBlack.id, teeWhite.id]);
  });

  it('scoreEntries: točno, među prva tri, propušteno', () => {
    // gornji dio točan, hlače ispravljene na drugu (plave su bile drugi prijedlog), jakna dodana ručno
    let entries = entriesFor(part('upper', PALETTE.white), part('pants', PALETTE.black));
    entries = chooseItem(entries, 'pants', jeansBlue.id);
    entries = addManual(entries, jacket.id);
    expect(scoreEntries(entries)).toEqual({ total: 2, top1: 1, top3: 2, missed: 1 });
  });

  it('scoreEntries: uklonjen prepoznati dio je promašaj, dio bez kandidata se ne broji', () => {
    let entries = entriesFor(part('pants', PALETTE.black), part('belt', PALETTE.brown)); // remena nema u ormaru
    entries = removeEntry(entries, 'pants');
    expect(scoreEntries(entries)).toEqual({ total: 1, top1: 0, top3: 0, missed: 0 });
  });

  it('sumScores zbraja outfite', () => {
    expect(sumScores([{ total: 3, top1: 2, top3: 3, missed: 0 }, { total: 4, top1: 3, top3: 4, missed: 1 }])).toEqual({ total: 7, top1: 5, top3: 7, missed: 1 });
    expect(sumScores([])).toEqual({ total: 0, top1: 0, top3: 0, missed: 0 });
  });
});
