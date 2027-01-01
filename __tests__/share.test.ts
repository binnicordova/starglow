import { presetRules } from '../src/domain/rules';
import { cardKind, cardTitle, challengeLink, inviteMessage, parseChallengeLink, STORE_URL } from '../src/domain/share';

const query = (link: string) => Object.fromEntries(new URL(link.replace('starglow://', 'https://x/')).searchParams);

describe('cards', () => {
  it('picks Day 1, weekly and Day 75 cards', () => {
    expect([1, 2, 7, 14, 74, 75].map(cardKind)).toEqual(['day1', 'progress', 'weekly', 'weekly', 'progress', 'day75']);
    expect(cardTitle(21)).toBe('Week 3');
    expect(cardTitle(75, 'The Lantern')).toBe('Meet The Lantern');
  });
});

describe('challenge links', () => {
  it('round-trips a preset', () => {
    const link = challengeLink('medium', presetRules('medium'));
    expect(link).toBe('starglow://join?p=medium');
    expect(parseChallengeLink(query(link))).toEqual({ presetId: 'medium', rules: presetRules('medium') });
  });

  it('round-trips custom rules, counters included', () => {
    const rules = [
      { id: 'water', label: 'Drink water', kind: 'water' as const, target: 7 },
      { id: 'own-1', label: 'Stretch & breathe', kind: 'check' as const },
    ];
    const parsed = parseChallengeLink(query(challengeLink('custom', rules)));
    expect(parsed).toEqual({
      presetId: 'custom',
      rules: [
        { id: 'water', label: 'Drink water', kind: 'water', target: 7 },
        { id: 'link-2', label: 'Stretch & breathe', kind: 'check' },
      ],
    });
  });

  it('rejects junk', () => {
    expect(parseChallengeLink({})).toBeNull();
    expect(parseChallengeLink({ p: 'extreme' })).toBeNull();
    expect(parseChallengeLink({ r: '{not json' })).toBeNull();
    expect(parseChallengeLink({ r: '[]' })).toBeNull();
    expect(parseChallengeLink({ r: '[[42,"check"]]' })).toBeNull();
  });

  it('puts the link and the store fallback in the invite', () => {
    const msg = inviteMessage('starglow://join?p=soft', 3);
    expect(msg).toContain('starglow://join?p=soft');
    expect(msg).toContain(STORE_URL);
  });
});
