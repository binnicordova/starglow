jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

import { presetRules } from '../src/domain/rules';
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
});
