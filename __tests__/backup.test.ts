import { backupFileName, BACKUP_FORMAT, parseBackup, serializeBackup } from '../src/domain/backup';
import { presetRules } from '../src/domain/rules';

const challenge = { presetId: 'medium' as const, rules: presetRules('medium'), startDate: '2027-01-01' };
const days = {
  '2027-01-01': { checked: ['move'], water: 8, reading: 10, note: 'Day one' },
  '2027-01-02': { checked: [], water: 0, reading: 0, note: '', mark: 'rest' as const },
};

describe('backup', () => {
  it('round-trips challenge, days and reminder', () => {
    const text = serializeBackup(
      { challenge, days, reminder: { hour: 20, minute: 0 } },
      new Date('2027-01-03T10:00:00Z'),
    );
    const parsed = parseBackup(text);
    expect(parsed).toEqual({ ok: true, data: { challenge, days, reminder: { hour: 20, minute: 0 } } });
  });

  it('never carries Pass ownership', () => {
    const text = serializeBackup({ challenge, days, reminder: null }, new Date());
    expect(text).not.toMatch(/pass/i);
    const forged = JSON.stringify({ ...JSON.parse(text), passOwned: true });
    const parsed = parseBackup(forged);
    expect(parsed.ok && 'passOwned' in parsed.data).toBe(false);
  });

  it('rejects files that are not Starglow backups', () => {
    expect(parseBackup('not json')).toEqual({ ok: false, reason: 'not-starglow' });
    expect(parseBackup('{"format":"other"}')).toEqual({ ok: false, reason: 'not-starglow' });
    expect(parseBackup('[]')).toEqual({ ok: false, reason: 'not-starglow' });
  });

  it('rejects newer versions and damaged challenges', () => {
    expect(parseBackup(JSON.stringify({ format: BACKUP_FORMAT, version: 99, challenge: null }))).toEqual({
      ok: false,
      reason: 'newer',
    });
    const bad = { format: BACKUP_FORMAT, version: 1, challenge: { ...challenge, startDate: '2027-02-31' } };
    expect(parseBackup(JSON.stringify(bad))).toEqual({ ok: false, reason: 'invalid' });
    expect(parseBackup('x'.repeat(1_000_001))).toEqual({ ok: false, reason: 'invalid' });
  });

  it('drops bad days and clamps values instead of failing', () => {
    const text = JSON.stringify({
      format: BACKUP_FORMAT,
      version: 1,
      challenge,
      days: {
        'not-a-day': { checked: [] },
        '2027-01-01': { checked: ['move', 'move', 3], water: -4, reading: 1e9, note: 'n'.repeat(900), mark: 'skip' },
      },
      reminder: { hour: 25, minute: 0 },
    });
    const parsed = parseBackup(text);
    if (!parsed.ok) throw new Error('expected ok');
    expect(Object.keys(parsed.data.days)).toEqual(['2027-01-01']);
    const day = parsed.data.days['2027-01-01']!;
    expect(day.checked).toEqual(['move']);
    expect(day.water).toBe(0);
    expect(day.reading).toBe(100);
    expect(day.note).toHaveLength(500);
    expect(day.mark).toBeUndefined();
    expect(parsed.data.reminder).toBeNull();
  });

  it('accepts an empty backup with no challenge', () => {
    const parsed = parseBackup(serializeBackup({ challenge: null, days: {}, reminder: null }, new Date()));
    expect(parsed).toEqual({ ok: true, data: { challenge: null, days: {}, reminder: null } });
  });

  it('names files by day', () => {
    expect(backupFileName('2027-01-03')).toBe('starglow-backup-2027-01-03.json');
  });
});
