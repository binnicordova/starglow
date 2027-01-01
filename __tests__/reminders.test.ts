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

  it('schedules nothing without a challenge or with a bad time', () => {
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
