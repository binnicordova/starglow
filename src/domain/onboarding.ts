import { addDays, DayKey, fromDayKey } from './dates';
import { FREE_CUSTOM_RULE_LIMIT, MAX_RULE_LABEL, PRESETS, Rule } from './rules';

export interface StartOption {
  key: DayKey;
  label: string;
}

/** Today (the default), tomorrow and the next Monday, so nobody needs a date picker. */
export function startDateOptions(today: DayKey): StartOption[] {
  const weekday = fromDayKey(today).getDay(); // 0 = Sunday
  const toMonday = (8 - weekday) % 7 || 7;
  const options: StartOption[] = [
    { key: today, label: 'Today' },
    { key: addDays(today, 1), label: 'Tomorrow' },
  ];
  if (toMonday > 1) options.push({ key: addDays(today, toMonday), label: 'Next Monday' });
  return options;
}

/** Every distinct rule from the presets, for building a custom set. The hardest version of each wins. */
export function ruleCatalog(): Rule[] {
  const byId = new Map<string, Rule>();
  for (const preset of PRESETS) for (const rule of preset.rules) byId.set(rule.id, { ...rule });
  return [...byId.values()];
}

/** A free user's own rule, or null when the label is empty or the free limit is reached. */
export function makeOwnRule(label: string, existing: Rule[], limit = FREE_CUSTOM_RULE_LIMIT): Rule | null {
  const clean = label.trim().slice(0, MAX_RULE_LABEL);
  if (!clean) return null;
  const own = existing.filter((r) => r.id.startsWith('own-'));
  if (own.length >= limit) return null;
  let n = own.length + 1;
  while (existing.some((r) => r.id === `own-${n}`)) n++;
  return { id: `own-${n}`, label: clean, kind: 'check' };
}

export const REMINDER_TIMES: readonly { hour: number; minute: number }[] = [
  { hour: 7, minute: 30 },
  { hour: 12, minute: 30 },
  { hour: 20, minute: 0 },
  { hour: 21, minute: 30 },
];

export function formatTime(hour: number, minute: number): string {
  const h = hour % 12 === 0 ? 12 : hour % 12;
  return `${h}:${String(minute).padStart(2, '0')} ${hour < 12 ? 'AM' : 'PM'}`;
}

export function formatDay(key: DayKey): string {
  const date = fromDayKey(key);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[date.getMonth()]} ${date.getDate()}`;
}
