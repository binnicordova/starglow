import { addDays, daysBetween, DayKey } from './dates';
import { PresetId, Rule } from './rules';

export const CHALLENGE_LENGTH = 75;

export type DayMark = 'flex' | 'rest';

export interface DayEntry {
  /** Ids of `check` rules ticked off. */
  checked: string[];
  water: number;
  reading: number;
  note: string;
  /** A flex or rest day lights no star and simply moves the finish date. */
  mark?: DayMark;
}

export interface Challenge {
  presetId: PresetId;
  rules: Rule[];
  startDate: DayKey;
  /** Name given at Day 75. */
  constellationName?: string;
  finishedOn?: DayKey;
}

export type Days = Record<DayKey, DayEntry>;

export const emptyDay = (): DayEntry => ({ checked: [], water: 0, reading: 0, note: '' });

export function isDayComplete(rules: Rule[], entry: DayEntry | undefined): boolean {
  if (!entry || entry.mark || rules.length === 0) return false;
  return rules.every((rule) => {
    if (rule.kind === 'water') return entry.water >= (rule.target ?? 1);
    if (rule.kind === 'reading') return entry.reading >= (rule.target ?? 1);
    return entry.checked.includes(rule.id);
  });
}

export function ruleProgress(rules: Rule[], entry: DayEntry | undefined): { done: number; total: number } {
  const total = rules.length;
  if (!entry) return { done: 0, total };
  const done = rules.filter((rule) => {
    if (rule.kind === 'water') return entry.water >= (rule.target ?? 1);
    if (rule.kind === 'reading') return entry.reading >= (rule.target ?? 1);
    return entry.checked.includes(rule.id);
  }).length;
  return { done, total };
}

export interface Progress {
  /** Completed days, capped at 75. Each one is a lit star. */
  stars: number;
  /** The star today's check-in works toward (1-based). */
  dayNumber: number;
  /** Stars lit, in order, with the day they were lit. */
  litDays: DayKey[];
  flexDays: number;
  restDays: number;
  /** Past days with neither a star nor a mark. They never reset anything. */
  missedDays: number;
  /** Earliest day the 75th star can be lit if every day from today is completed. */
  projectedFinish: DayKey;
  todayComplete: boolean;
  finished: boolean;
  /** Days between start and today, inclusive; 0 before the start date. */
  elapsed: number;
}

export function computeProgress(challenge: Challenge, days: Days, today: DayKey): Progress {
  const litDays: DayKey[] = [];
  let flexDays = 0;
  let restDays = 0;
  let missedDays = 0;
  const elapsed = Math.max(0, daysBetween(challenge.startDate, today) + 1);

  for (let i = 0; i < elapsed; i++) {
    const key = addDays(challenge.startDate, i);
    const entry = days[key];
    if (isDayComplete(challenge.rules, entry)) {
      if (litDays.length < CHALLENGE_LENGTH) litDays.push(key);
    } else if (entry?.mark === 'flex') flexDays++;
    else if (entry?.mark === 'rest') restDays++;
    else if (key !== today) missedDays++;
  }

  const stars = litDays.length;
  const finished = stars >= CHALLENGE_LENGTH;
  const todayComplete = isDayComplete(challenge.rules, days[today]);
  const todayMarked = Boolean(days[today]?.mark);
  const firstOpenDay = daysBetween(today, challenge.startDate) > 0 ? challenge.startDate : today;
  const remaining = CHALLENGE_LENGTH - stars;
  let projectedFinish: DayKey;
  if (finished) projectedFinish = litDays[CHALLENGE_LENGTH - 1] ?? today;
  else {
    // Today still counts if it is not done and not marked; otherwise the next star is tomorrow at the earliest.
    const startFrom = firstOpenDay === today && (todayComplete || todayMarked) ? addDays(today, 1) : firstOpenDay;
    projectedFinish = addDays(startFrom, remaining - 1);
  }

  return {
    stars,
    dayNumber: Math.min(CHALLENGE_LENGTH, todayComplete ? stars : stars + 1),
    litDays,
    flexDays,
    restDays,
    missedDays,
    projectedFinish,
    todayComplete,
    finished,
    elapsed,
  };
}
