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

async function ensurePermission(ask: boolean): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!ask || !current.canAskAgain) return false;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

let queue: Promise<unknown> = Promise.resolve();
let latest: Reminder | null = null;
let latestAsk = true;

/**
 * Makes the scheduled notifications match the saved reminder: at most one daily local
 * notification, nothing when the reminder is off. Calls run one at a time and each applies
 * the latest requested value, so quick changes can never leave two reminders scheduled.
 *
 * `ask: false` only checks the permission and never shows the system dialog. Use it for
 * background re-syncs (e.g. returning to the app) so a user who just said no isn't asked again.
 */
export function syncReminder(reminder: Reminder | null, options: { ask?: boolean } = {}): Promise<ReminderStatus> {
  latest = reminder;
  latestAsk = options.ask ?? true;
  const run = queue.then(() => applyReminder(latest, latestAsk));
  queue = run.catch(() => {});
  return run;
}

async function applyReminder(reminder: Reminder | null, ask: boolean): Promise<ReminderStatus> {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (!reminder) return 'off';
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
        name: 'Daily reminder',
        importance: AndroidImportance.DEFAULT,
      });
    }
    if (!(await ensurePermission(ask))) return 'denied';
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
