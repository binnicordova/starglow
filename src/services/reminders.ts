import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import { REMINDER_CONTENT } from '../domain/reminders';
import type { Reminder } from '../store/useStarglow';

const CHANNEL_ID = 'daily-reminder';

export type ReminderStatus = 'off' | 'scheduled' | 'denied' | 'error';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

async function ensurePermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

let queue: Promise<unknown> = Promise.resolve();
let latest: Reminder | null = null;

/**
 * Makes the scheduled notifications match the saved reminder: at most one daily local
 * notification, nothing when the reminder is off. Calls run one at a time and each applies
 * the latest requested value, so quick changes can never leave two reminders scheduled.
 */
export function syncReminder(reminder: Reminder | null): Promise<ReminderStatus> {
  latest = reminder;
  const run = queue.then(() => applyReminder(latest));
  queue = run.catch(() => {});
  return run;
}

async function applyReminder(reminder: Reminder | null): Promise<ReminderStatus> {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (!reminder) return 'off';
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
        name: 'Daily reminder',
        importance: AndroidImportance.DEFAULT,
      });
    }
    if (!(await ensurePermission())) return 'denied';
    await Notifications.scheduleNotificationAsync({
      content: { title: REMINDER_CONTENT.title, body: REMINDER_CONTENT.body },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: reminder.hour,
        minute: reminder.minute,
        channelId: CHANNEL_ID,
      },
    });
    return 'scheduled';
  } catch {
    return 'error';
  }
}
