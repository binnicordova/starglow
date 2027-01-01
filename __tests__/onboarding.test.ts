import { formatDay, formatTime, makeOwnRule, ruleCatalog, startDateOptions } from '../src/domain/onboarding';

describe('startDateOptions', () => {
  it('defaults to today and offers tomorrow and next Monday', () => {
    // 2027-01-01 is a Friday.
    expect(startDateOptions('2027-01-01')).toEqual([
      { key: '2027-01-01', label: 'Today' },
      { key: '2027-01-02', label: 'Tomorrow' },
      { key: '2027-01-04', label: 'Next Monday' },
    ]);
  });

  it('skips next Monday when it is tomorrow', () => {
    // 2027-01-03 is a Sunday.
    expect(startDateOptions('2027-01-03').map((o) => o.label)).toEqual(['Today', 'Tomorrow']);
  });

  it('on a Monday offers the Monday a week later', () => {
    expect(startDateOptions('2027-01-04')[2]).toEqual({ key: '2027-01-11', label: 'Next Monday' });
  });
});

describe('ruleCatalog', () => {
  it('lists each preset rule once', () => {
    const ids = ruleCatalog().map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toEqual(expect.arrayContaining(['water', 'reading', 'move', 'sleep']));
  });
});

describe('makeOwnRule', () => {
  it('adds up to the free limit', () => {
    let rules = ruleCatalog().slice(0, 2);
    for (const label of ['Stretch', 'Journal', 'Walk outside']) {
      const rule = makeOwnRule(label, rules);
      expect(rule).not.toBeNull();
      rules = [...rules, rule!];
    }
    expect(rules.filter((r) => r.id.startsWith('own-')).map((r) => r.id)).toEqual(['own-1', 'own-2', 'own-3']);
    expect(makeOwnRule('One more', rules)).toBeNull();
  });

  it('rejects empty labels and never reuses an id', () => {
    expect(makeOwnRule('   ', [])).toBeNull();
    const rule = makeOwnRule('Stretch', [{ id: 'own-1', label: 'Old', kind: 'check' }], 5);
    expect(rule?.id).toBe('own-2');
  });
});

describe('formatting', () => {
  it('formats times and days', () => {
    expect(formatTime(7, 30)).toBe('7:30 AM');
    expect(formatTime(12, 0)).toBe('12:00 PM');
    expect(formatTime(21, 5)).toBe('9:05 PM');
    expect(formatDay('2027-03-16')).toBe('Mar 16');
  });
});

describe('msUntilMidnight', () => {
  const { msUntilMidnight } = require('../src/ui/useToday') as typeof import('../src/ui/useToday');

  it('counts to just after the next local midnight', () => {
    expect(msUntilMidnight(new Date(2027, 0, 1, 23, 59, 0))).toBe(61_000);
    expect(msUntilMidnight(new Date(2027, 0, 1, 0, 0, 0))).toBe(86_401_000);
  });
});
