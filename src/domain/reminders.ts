import type { Reminder } from '../store/useStarglow';

/** Reminder times are whole local wall-clock times; anything else is treated as "no reminder". */
export function isValidReminder(value: unknown): value is Reminder {
  if (!value || typeof value !== 'object') return false;
  const { hour, minute } = value as Record<string, unknown>;
  return (
    Number.isInteger(hour) &&
    Number.isInteger(minute) &&
    (hour as number) >= 0 &&
    (hour as number) <= 23 &&
    (minute as number) >= 0 &&
    (minute as number) <= 59
  );
}

export function sameReminder(a: Reminder | null, b: Reminder | null): boolean {
  if (a === null || b === null) return a === b;
  return a.hour === b.hour && a.minute === b.minute;
}

/** The reminder to schedule: only while a challenge exists, and only a valid time. */
export function effectiveReminder(reminder: Reminder | null, hasChallenge: boolean): Reminder | null {
  return hasChallenge && isValidReminder(reminder) ? reminder : null;
}

/** Gentle, guilt-free copy. It repeats daily, so it can't mention a day number or streak. */
export const REMINDER_CONTENT = {
  title: 'Your star is waiting',
  body: "Check in when you're ready. A flex or rest day counts as a pause, never a restart.",
} as const;
