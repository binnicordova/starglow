import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { DayKey, toDayKey } from '../domain/dates';

/** Milliseconds until the next local midnight (plus a second of slack). */
export function msUntilMidnight(now: Date): number {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1);
  return Math.max(1000, next.getTime() - now.getTime());
}

/**
 * Today's local day key, kept fresh when the app returns to the foreground and at midnight,
 * so a screen left open overnight never writes into yesterday.
 */
export function useToday(): DayKey {
  const [today, setToday] = useState(() => toDayKey(new Date()));

  useEffect(() => {
    const refresh = () => setToday(toDayKey(new Date()));
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      timer = setTimeout(() => {
        refresh();
        schedule();
      }, msUntilMidnight(new Date()));
    };
    schedule();
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      refresh();
      clearTimeout(timer);
      schedule();
    });
    return () => {
      clearTimeout(timer);
      sub.remove();
    };
  }, []);

  return today;
}
