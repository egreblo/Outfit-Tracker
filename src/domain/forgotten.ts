/**
 * "Zaboravljeni" komadi: što dugo nije nošeno i što s tim.
 * Uključuje i mali automat stanja za eskalaciju u tri koraka (razlog -> kombinacije -> kviz -> odluka).
 */
import { seasonOf, type DayString } from './dates';
import type { ItemStats } from './stats';
import type { Id, Item } from './types';
import { itemFitsWeather, type WeatherNeeds } from './weather';

/** Nakon koliko dana bez nošenja komad smatramo zaboravljenim. */
export const FORGOTTEN_AFTER_DAYS = 90;

/** Komad izvan sezone nije "zaboravljen" (zimski kaput ljeti). */
export function isInSeason(item: Pick<Item, 'seasons'>, today: DayString): boolean {
  return item.seasons.length === 0 || item.seasons.includes(seasonOf(today));
}

export function isForgotten(item: Item, stat: ItemStats | undefined, today: DayString, thresholdDays = FORGOTTEN_AFTER_DAYS): boolean {
  if (item.archivedAt || !stat) return false;
  return stat.idleDays >= thresholdDays && isInSeason(item, today);
}

export interface ForgottenEntry {
  item: Item;
  idleDays: number;
}

/**
 * Zaboravljeni komadi, od najdulje nenošenog.
 * Ako je zadano vrijeme (`needs`), vraćaju se samo oni koji mu odgovaraju
 * (kartica na naslovnoj prikazuje samo prikladne komade).
 */
export function forgottenItems(
  items: readonly Item[],
  stats: ReadonlyMap<Id, ItemStats>,
  today: DayString,
  options: { needs?: WeatherNeeds; thresholdDays?: number } = {},
): ForgottenEntry[] {
  const entries: ForgottenEntry[] = [];
  for (const item of items) {
    const stat = stats.get(item.id);
    if (!isForgotten(item, stat, today, options.thresholdDays)) continue;
    if (options.needs && !itemFitsWeather(item, options.needs)) continue;
    entries.push({ item, idleDays: stat?.idleDays ?? 0 });
  }
  return entries.sort((a, b) => b.idleDays - a.idleDays);
}

// --- Eskalacija ---------------------------------------------------------------

export type Reason = 'forgot' | 'dislike' | 'no_pairing';
export type Decision = 'keep' | 'keep_sentimental' | 'donate' | 'sell';

export interface QuizAnswers {
  fit?: boolean;
  color?: boolean;
  comfort?: boolean;
  style?: boolean;
}

export type EscalationState =
  | { step: 1 }
  | { step: 2; reason: Reason }
  | { step: 3; reason: Reason; quiz: QuizAnswers }
  | { step: 'done'; decision: Decision };

export type EscalationAction =
  | { type: 'answer'; reason: Reason }
  | { type: 'continue' }
  | { type: 'quiz'; key: keyof QuizAnswers; value: boolean }
  | { type: 'decide'; decision: Decision }
  | { type: 'reset' };

export const INITIAL_ESCALATION: EscalationState = { step: 1 };

export function escalationReducer(state: EscalationState, action: EscalationAction): EscalationState {
  switch (action.type) {
    case 'reset':
      return INITIAL_ESCALATION;
    case 'answer':
      // "Ne sviđa mi se" odmah vodi na kviz; ostalo prvo na prijedlog kombinacija.
      return state.step === 1
        ? action.reason === 'dislike'
          ? { step: 3, reason: action.reason, quiz: {} }
          : { step: 2, reason: action.reason }
        : state;
    case 'continue':
      return state.step === 2 ? { step: 3, reason: state.reason, quiz: {} } : state;
    case 'quiz':
      return state.step === 3 ? { ...state, quiz: { ...state.quiz, [action.key]: action.value } } : state;
    case 'decide':
      return { step: 'done', decision: action.decision };
    default:
      return state;
  }
}

/** Prijedlog odluke iz kviza: što više "da", to je veća šansa da se komad zadrži. */
export function suggestDecision(quiz: QuizAnswers): 'keep' | 'donate' {
  const answers = Object.values(quiz);
  const yes = answers.filter(Boolean).length;
  return yes >= 3 || (answers.length > 0 && yes / answers.length >= 0.75) ? 'keep' : 'donate';
}
