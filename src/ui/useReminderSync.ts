import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { create } from 'zustand';

import { CHALLENGE_LENGTH, computeProgress } from '../domain/challenge';
import { effectiveReminder } from '../domain/reminders';
import { ReminderStatus, syncReminder } from '../services/reminders';
import { useStarglow } from '../store/useStarglow';
import { useToday } from './useToday';

/** Last scheduling result, kept in memory only so the Today screen can explain a denial. */
export const useReminderStatus = create<{ status: ReminderStatus }>(() => ({ status: 'off' }));

/** True while a challenge is started and its 75th star isn't lit yet. */
export function useChallengeActive(): boolean {
  const today = useToday();
  return useStarglow((s) =>
    s.challenge ? computeProgress(s.challenge, s.days, today).stars < CHALLENGE_LENGTH : false,
  );
}

/** Keeps the OS schedule in step with the saved reminder. Mount once, after hydration. */
export function useReminderSync() {
  const hydrated = useStarglow((s) => s.hydrated);
  const active = useChallengeActive();
  const hour = useStarglow((s) => s.reminder?.hour);
  const minute = useStarglow((s) => s.reminder?.minute);
  // Bumped when the app returns to the foreground after a denial, so turning notifications
  // on in system settings takes effect without a restart.
  const [retry, setRetry] = useState(0);
  const lastRetry = useRef(0);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      const { status } = useReminderStatus.getState();
      if (state === 'active' && (status === 'denied' || status === 'error')) setRetry((n) => n + 1);
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    let cancelled = false;
    const reminder = hour === undefined || minute === undefined ? null : { hour, minute };
    // A foreground retry only checks the permission; asking happens when the user picks a time.
    const ask = retry === lastRetry.current;
    lastRetry.current = retry;
    syncReminder(effectiveReminder(reminder, active), { ask }).then((status) => {
      if (!cancelled) useReminderStatus.setState({ status });
    });
    return () => {
      cancelled = true;
    };
  }, [hydrated, active, hour, minute, retry]);
}
