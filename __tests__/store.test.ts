jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

import { Rule, presetRules } from '../src/domain/rules';
import { useStarglow } from '../src/store/useStarglow';

describe('useStarglow', () => {
  beforeEach(() => useStarglow.getState().resetChallenge());

  it('records a check-in', () => {
    const s = useStarglow.getState();
    s.startChallenge({ presetId: 'soft', rules: presetRules('soft'), startDate: '2027-01-01' });
    s.toggleRule('2027-01-01', 'move');
    s.setCounter('2027-01-01', 'water', 3);
    s.setNote('2027-01-01', 'first day');
    s.setMark('2027-01-02', 'rest');
    const { days } = useStarglow.getState();
    expect(days['2027-01-01']).toEqual({ checked: ['move'], water: 3, reading: 0, note: 'first day' });
    expect(days['2027-01-02']?.mark).toBe('rest');
    s.toggleRule('2027-01-01', 'move');
    s.setMark('2027-01-02', undefined);
    expect(useStarglow.getState().days['2027-01-01']?.checked).toEqual([]);
    expect(useStarglow.getState().days['2027-01-02']?.mark).toBeUndefined();
  });

  it('clamps counters', () => {
    useStarglow.getState().setCounter('2027-01-01', 'water', -4);
    expect(useStarglow.getState().days['2027-01-01']?.water).toBe(0);
  });

  it('keeps the analytics star mark across restore and resets it for a new challenge', () => {
    const rules = presetRules('soft');
    const lit = {
      checked: rules.map((r: Rule) => r.id),
      water: Math.max(0, ...rules.map((r) => (r.kind === 'water' ? (r.target ?? 1) : 0))),
      reading: Math.max(0, ...rules.map((r) => (r.kind === 'reading' ? (r.target ?? 1) : 0))),
      note: '',
    };
    const s = useStarglow.getState();
    s.startChallenge({ presetId: 'soft', rules, startDate: '2027-01-01' });
    s.setTrackedStars(5);
    s.startChallenge({ presetId: 'soft', rules, startDate: '2027-01-02' });
    expect(useStarglow.getState().trackedStars).toBe(0);
    // A restored challenge with no lit days starts its mark at 0; with lit days it starts at their
    // count, so restored stars are never sent again (computed the same way as Today).
    s.setTrackedStars(9);
    s.replaceAll({ challenge: { presetId: 'soft', rules, startDate: '2027-01-01' }, days: {}, reminder: null });
    expect(useStarglow.getState().trackedStars).toBe(0);
    s.replaceAll({
      challenge: { presetId: 'soft', rules, startDate: '2026-12-01' },
      days: { '2026-12-01': lit, '2026-12-02': lit },
      reminder: null,
    });
    expect(useStarglow.getState().trackedStars).toBe(2);
    s.setTrackedStars(9);
    s.resetChallenge();
    expect(useStarglow.getState().trackedStars).toBe(0);
  });
});
