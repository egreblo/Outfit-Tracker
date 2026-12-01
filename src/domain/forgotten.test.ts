import { describe, expect, it } from 'vitest';
import { escalationReducer, forgottenItems, INITIAL_ESCALATION, isForgotten, suggestDecision } from './forgotten';
import { computeItemStats } from './stats';
import { makeItem } from './testing';

const TODAY = '2026-12-01'; // zima

describe('forgotten', () => {
  it('komad bez nošenja 90+ dana u sezoni je zaboravljen', () => {
    const vest = makeItem({ kind: 'vest', createdAt: '2026-08-01T00:00:00.000Z' });
    const stats = computeItemStats([vest], [], TODAY);
    expect(isForgotten(vest, stats.get(vest.id), TODAY)).toBe(true);
  });

  it('komad izvan sezone nije zaboravljen (kratke hlače u prosincu)', () => {
    const shorts = makeItem({ kind: 'shorts', createdAt: '2026-01-01T00:00:00.000Z' });
    const stats = computeItemStats([shorts], [], TODAY);
    expect(isForgotten(shorts, stats.get(shorts.id), TODAY)).toBe(false);
  });

  it('arhivirani komad nije zaboravljen', () => {
    const vest = makeItem({ kind: 'vest', createdAt: '2026-01-01T00:00:00.000Z', archivedAt: '2026-11-01T00:00:00.000Z' });
    const stats = computeItemStats([vest], [], TODAY);
    expect(isForgotten(vest, stats.get(vest.id), TODAY)).toBe(false);
  });

  it('forgottenItems sortira po neaktivnosti i filtrira po vremenu', () => {
    const older = makeItem({ kind: 'vest', createdAt: '2026-05-01T00:00:00.000Z', seasons: ['winter'] });
    const newer = makeItem({ kind: 'sweater', createdAt: '2026-07-01T00:00:00.000Z', seasons: ['winter'] });
    const sneakers = makeItem({ kind: 'sneakers', createdAt: '2026-01-01T00:00:00.000Z', seasons: ['winter'], tempBands: ['warm', 'hot'] });
    const items = [newer, older, sneakers];
    const stats = computeItemStats(items, [], TODAY);

    expect(forgottenItems(items, stats, TODAY).map((e) => e.item.id)).toEqual([sneakers.id, older.id, newer.id]);
    // Hladno: tenisice (samo toplo/vruće) ispadaju.
    const cold = forgottenItems(items, stats, TODAY, { needs: { band: 'cold', rain: false, windy: false } });
    expect(cold.map((e) => e.item.id)).toEqual([older.id, newer.id]);
  });

  it('eskalacija: razlog -> kombinacije -> kviz -> odluka', () => {
    let state = escalationReducer(INITIAL_ESCALATION, { type: 'answer', reason: 'forgot' });
    expect(state).toEqual({ step: 2, reason: 'forgot' });
    state = escalationReducer(state, { type: 'continue' });
    expect(state).toEqual({ step: 3, reason: 'forgot', quiz: {} });
    state = escalationReducer(state, { type: 'quiz', key: 'fit', value: true });
    expect(state).toEqual({ step: 3, reason: 'forgot', quiz: { fit: true } });
    state = escalationReducer(state, { type: 'decide', decision: 'keep' });
    expect(state).toEqual({ step: 'done', decision: 'keep' });
    expect(escalationReducer(state, { type: 'reset' })).toEqual(INITIAL_ESCALATION);
  });

  it('"ne sviđa mi se" preskače prijedlog kombinacija', () => {
    expect(escalationReducer(INITIAL_ESCALATION, { type: 'answer', reason: 'dislike' })).toEqual({ step: 3, reason: 'dislike', quiz: {} });
  });

  it('suggestDecision: više "da" znači zadrži', () => {
    expect(suggestDecision({ fit: true, color: true, comfort: true, style: false })).toBe('keep');
    expect(suggestDecision({ fit: false, color: false, comfort: true, style: false })).toBe('donate');
    expect(suggestDecision({})).toBe('donate');
  });
});
