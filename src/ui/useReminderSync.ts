import { useEffect } from 'react';
import { create } from 'zustand';

import { effectiveReminder } from '../domain/reminders';
import { ReminderStatus, syncReminder } from '../services/reminders';
import { useStarglow } from '../store/useStarglow';

/** Last scheduling result, kept in memory only so the Today screen can explain a denial. */
export const useReminderStatus = create<{ status: ReminderStatus }>(() => ({ status: 'off' }));

/** Keeps the OS schedule in step with the saved reminder. Mount once, after hydration. */
export function useReminderSync() {
  const hydrated = useStarglow((s) => s.hydrated);
  const hasChallenge = useStarglow((s) => s.challenge !== null);
  const hour = useStarglow((s) => s.reminder?.hour);
  const minute = useStarglow((s) => s.reminder?.minute);

  useEffect(() => {
    if (!hydrated) return;
    let cancelled = false;
    const reminder = hour === undefined || minute === undefined ? null : { hour, minute };
    syncReminder(effectiveReminder(reminder, hasChallenge)).then((status) => {
      if (!cancelled) useReminderStatus.setState({ status });
    });
    return () => {
      cancelled = true;
    };
  }, [hydrated, hasChallenge, hour, minute]);
}
