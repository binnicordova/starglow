import {
  CHALLENGE_LENGTH,
  Challenge,
  computeProgress,
  Days,
  emptyDay,
  isDayComplete,
  ruleProgress,
} from '../src/domain/challenge';
import { addDays, daysBetween, isDayKey, toDayKey } from '../src/domain/dates';
import { presetRules, sanitizeRules } from '../src/domain/rules';
import { cleanConstellationName, constellation, seedFrom } from '../src/domain/sky';

const rules = presetRules('soft');
const start = '2027-01-01';
const challenge: Challenge = { presetId: 'soft', rules, startDate: start };
const done = () => ({ ...emptyDay(), water: 6, reading: 5, checked: ['move', 'calm'] });

describe('dates', () => {
  it('handles month and year boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-02-28', 1)).toBe('2027-03-01');
    expect(daysBetween('2027-01-31', '2027-03-01')).toBe(29);
    expect(daysBetween('2027-03-01', '2027-01-31')).toBe(-29);
    expect(toDayKey(new Date(2027, 0, 5, 23, 59))).toBe('2027-01-05');
    expect(isDayKey('2027-02-30')).toBe(false);
    expect(isDayKey('2027-02-28')).toBe(true);
  });
});

describe('isDayComplete', () => {
  it('needs every rule and counter target', () => {
    expect(isDayComplete(rules, done())).toBe(true);
    expect(isDayComplete(rules, { ...done(), water: 5 })).toBe(false);
    expect(isDayComplete(rules, { ...done(), checked: ['move'] })).toBe(false);
    expect(isDayComplete(rules, { ...done(), mark: 'rest' })).toBe(false);
  });
});

describe('computeProgress', () => {
  it('starts at day 1 with a finish date 74 days out', () => {
    const p = computeProgress(challenge, {}, start);
    expect(p).toMatchObject({ stars: 0, dayNumber: 1, missedDays: 0, finished: false });
    expect(p.projectedFinish).toBe(addDays(start, 74));
  });

  it('never resets on a missed day; it only moves the finish date', () => {
    const days: Days = { [start]: done(), [addDays(start, 2)]: done() };
    const p = computeProgress(challenge, days, addDays(start, 2));
    expect(p.stars).toBe(2);
    expect(p.missedDays).toBe(1);
    expect(p.todayComplete).toBe(true);
    expect(p.projectedFinish).toBe(addDays(start, 3 + 72));
  });

  it('flex and rest days move the finish date without a star', () => {
    const days: Days = { [start]: done(), [addDays(start, 1)]: { ...emptyDay(), mark: 'flex' } };
    const p = computeProgress(challenge, days, addDays(start, 1));
    expect(p).toMatchObject({ stars: 1, flexDays: 1, missedDays: 0, dayNumber: 2 });
    expect(p.projectedFinish).toBe(addDays(start, 2 + 73));
  });

  it('finishes at 75 stars', () => {
    const days: Days = {};
    for (let i = 0; i < 80; i++) days[addDays(start, i)] = done();
    const p = computeProgress(challenge, days, addDays(start, 79));
    expect(p.stars).toBe(CHALLENGE_LENGTH);
    expect(p.finished).toBe(true);
    expect(p.dayNumber).toBe(75);
    expect(p.projectedFinish).toBe(addDays(start, 74));
  });

  it('handles a future start date', () => {
    const p = computeProgress({ ...challenge, startDate: addDays(start, 3) }, {}, start);
    expect(p.elapsed).toBe(0);
    expect(p.projectedFinish).toBe(addDays(start, 3 + 74));
  });
});

describe('sanitizeRules', () => {
  it('drops junk and clamps targets', () => {
    const out = sanitizeRules([
      { id: 'a', label: ' Walk ', kind: 'check' },
      { id: 'a', label: 'dupe', kind: 'check' },
      { id: 'w', label: 'Water', kind: 'water', target: 999 },
      { id: 'x', label: '', kind: 'check' },
      { id: 'y', label: 'Bad', kind: 'nope' },
      null,
    ]);
    expect(out).toEqual([
      { id: 'a', label: 'Walk', kind: 'check' },
      { id: 'w', label: 'Water', kind: 'water', target: 50 },
    ]);
  });
});

describe('constellation', () => {
  it('is deterministic and in bounds', () => {
    const a = constellation(seedFrom('2027-01-01'));
    expect(a).toHaveLength(75);
    expect(constellation(seedFrom('2027-01-01'))).toEqual(a);
    for (const s of a) {
      expect(s.x).toBeGreaterThanOrEqual(0.04);
      expect(s.x).toBeLessThanOrEqual(0.96);
    }
  });
});

describe('ruleProgress', () => {
  const rules = presetRules('soft');

  it('counts each finished habit, counters included', () => {
    expect(ruleProgress(rules, undefined)).toEqual({ done: 0, total: 4 });
    const entry = { ...emptyDay(), water: 6, reading: 2, checked: ['move'] };
    expect(ruleProgress(rules, entry)).toEqual({ done: 2, total: 4 });
    expect(ruleProgress(rules, { ...entry, reading: 5, checked: ['move', 'calm'] })).toEqual({ done: 4, total: 4 });
  });
});

describe('cleanConstellationName', () => {
  it('trims, collapses spaces and caps the length', () => {
    expect(cleanConstellationName('  The   Quiet  Fox ')).toBe('The Quiet Fox');
    expect(cleanConstellationName('   ')).toBe('');
    expect(cleanConstellationName('x'.repeat(60))).toHaveLength(40);
  });
});
