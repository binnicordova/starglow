import { effectiveReminder, isValidReminder, REMINDER_CONTENT, sameReminder } from '../src/domain/reminders';

describe('reminders', () => {
  it('accepts only whole local times', () => {
    expect(isValidReminder({ hour: 20, minute: 0 })).toBe(true);
    expect(isValidReminder({ hour: 0, minute: 59 })).toBe(true);
    expect(isValidReminder({ hour: 24, minute: 0 })).toBe(false);
    expect(isValidReminder({ hour: 7.5, minute: 0 })).toBe(false);
    expect(isValidReminder({ hour: '7', minute: 0 })).toBe(false);
    expect(isValidReminder(null)).toBe(false);
  });

  it('compares reminders by time', () => {
    expect(sameReminder({ hour: 7, minute: 30 }, { hour: 7, minute: 30 })).toBe(true);
    expect(sameReminder({ hour: 7, minute: 30 }, null)).toBe(false);
    expect(sameReminder(null, null)).toBe(true);
  });

  it('schedules nothing once the challenge is finished or absent, or with a bad time', () => {
    // A finished challenge (75th star lit) is not active.
    expect(effectiveReminder({ hour: 20, minute: 0 }, false)).toBeNull();
    expect(effectiveReminder({ hour: 99, minute: 0 }, true)).toBeNull();
    expect(effectiveReminder(null, true)).toBeNull();
    expect(effectiveReminder({ hour: 20, minute: 0 }, true)).toEqual({ hour: 20, minute: 0 });
  });

  it('never uses guilt or restart language', () => {
    const text = `${REMINDER_CONTENT.title} ${REMINDER_CONTENT.body}`.toLowerCase();
    expect(text).not.toMatch(/streak|lose|fail|75 hard|soft era/);
  });
});

describe('syncReminder', () => {
  const scheduled: unknown[] = [];
  const permission = { granted: true, canAskAgain: true };
  const requestPermissionsAsync = jest.fn(async () => ({ granted: false }));
  beforeAll(() => {
    jest.resetModules();
    jest.doMock('expo-notifications', () => ({
      setNotificationHandler: jest.fn(),
      getPermissionsAsync: jest.fn(async () => ({ ...permission })),
      requestPermissionsAsync,
      setNotificationChannelAsync: jest.fn(async () => null),
      AndroidImportance: { DEFAULT: 3 },
      SchedulableTriggerInputTypes: { DAILY: 'daily' },
      cancelAllScheduledNotificationsAsync: jest.fn(async () => {
        await new Promise((r) => setTimeout(r, 5));
        scheduled.length = 0;
      }),
      scheduleNotificationAsync: jest.fn(async (req: unknown) => {
        await new Promise((r) => setTimeout(r, 1));
        scheduled.push(req);
        return 'id';
      }),
    }));
  });

  it('leaves exactly one reminder after quick changes', async () => {
    const { syncReminder } = require('../src/services/reminders');
    await Promise.all([syncReminder({ hour: 7, minute: 30 }), syncReminder({ hour: 20, minute: 0 })]);
    expect(scheduled).toHaveLength(1);
    expect((scheduled[0] as { trigger: { hour: number } }).trigger.hour).toBe(20);
  });

  it('cancels everything when turned off', async () => {
    const { syncReminder } = require('../src/services/reminders');
    await expect(syncReminder(null)).resolves.toBe('off');
    expect(scheduled).toHaveLength(0);
  });

  it('asks when a time is picked, but a foreground retry after a denial only checks', async () => {
    const { syncReminder } = require('../src/services/reminders');
    permission.granted = false;
    await expect(syncReminder({ hour: 20, minute: 0 })).resolves.toBe('denied');
    expect(requestPermissionsAsync).toHaveBeenCalledTimes(1);
    await expect(syncReminder({ hour: 20, minute: 0 }, { ask: false })).resolves.toBe('denied');
    expect(requestPermissionsAsync).toHaveBeenCalledTimes(1);
    permission.granted = true;
    await expect(syncReminder({ hour: 20, minute: 0 }, { ask: false })).resolves.toBe('scheduled');
    expect(requestPermissionsAsync).toHaveBeenCalledTimes(1);
  });
});
