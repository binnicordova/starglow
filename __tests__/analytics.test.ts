import { REMOTE_DEFAULTS, RemoteValues } from '../src/config/analytics';
import { PASS_OFFER_MILESTONES } from '../src/config/monetization';
import { cleanParams, enabledThemeIds, eventEnabled, offerMilestones, readRemote } from '../src/domain/analytics';
import { track } from '../src/services/analytics';

const remote = (over: Partial<RemoteValues> = {}): RemoteValues => ({ ...REMOTE_DEFAULTS, ...over }) as RemoteValues;
const THEMES = ['night', 'dawn', 'aurora', 'ember'];

describe('analytics', () => {
  it('keeps only planned params and drops free text', () => {
    expect(cleanParams('star_lit', { star: 3, note: 'private' } as never)).toEqual({ star: 3 });
    expect(cleanParams('first_check_in', { star: 1 })).toEqual({});
    expect(cleanParams('pass_viewed', { source: 'x'.repeat(100) }).source).toHaveLength(40);
    expect(cleanParams('star_lit', { star: Number.NaN })).toEqual({});
  });

  it('honours the remote kill switch and drop list', () => {
    expect(eventEnabled('star_lit', remote())).toBe(true);
    expect(eventEnabled('star_lit', remote({ analytics_enabled: false }))).toBe(false);
    expect(eventEnabled('star_lit', remote({ analytics_disabled_events: 'theme_selected, star_lit' }))).toBe(false);
    expect(eventEnabled('pass_viewed', remote({ analytics_disabled_events: 'star_lit' }))).toBe(true);
  });

  it('filters themes from remote config but always keeps Night', () => {
    expect(enabledThemeIds(remote(), THEMES)).toEqual(THEMES);
    expect(enabledThemeIds(remote({ sky_themes: 'aurora,unknown' }), THEMES)).toEqual(['night', 'aurora']);
    expect(enabledThemeIds(remote({ sky_themes: '' }), THEMES)).toEqual(['night']);
  });

  it('reads offer milestones with a safe fallback', () => {
    expect(offerMilestones(remote())).toEqual([...PASS_OFFER_MILESTONES]);
    expect(offerMilestones(remote({ pass_offer_milestones: '5, 10' }))).toEqual([5, 10]);
    expect(offerMilestones(remote({ pass_offer_milestones: 'zero,-1,80' }))).toEqual([...PASS_OFFER_MILESTONES]);
  });

  it('reads typed remote values and keeps defaults for missing keys', () => {
    const values: Record<string, string> = { analytics_enabled: 'false', sky_themes: 'dawn' };
    const read = readRemote((key) =>
      key in values ? { asString: () => values[key]!, asBoolean: () => values[key] === 'true' } : undefined,
    );
    expect(read.analytics_enabled).toBe(false);
    expect(read.sky_themes).toBe('dawn');
    expect(read.pass_offer_milestones).toBe(REMOTE_DEFAULTS.pass_offer_milestones);
  });

  it('track() is a safe no-op without Firebase', () => {
    expect(() => track('star_lit', { star: 1 })).not.toThrow();
  });
});
