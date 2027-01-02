import { EVENTS, FUNNEL_EVENTS, REMOTE_DEFAULTS, RemoteValues } from '../src/config/analytics';
import { PASS_OFFER_MILESTONES } from '../src/config/monetization';
import {
  cleanParams,
  enabledThemeIds,
  eventEnabled,
  offerMilestones,
  passSource,
  readRemote,
  starEvents,
  withFunnelParams,
} from '../src/domain/analytics';
import { track } from '../src/services/analytics';

const remote = (over: Partial<RemoteValues> = {}): RemoteValues => ({ ...REMOTE_DEFAULTS, ...over }) as RemoteValues;
const THEMES = ['night', 'dawn', 'aurora', 'ember'];

describe('analytics', () => {
  it('keeps only planned params and drops free text', () => {
    expect(cleanParams('star_lit', { star: 3, note: 'private' } as never)).toEqual({ star: 3 });
    expect(cleanParams('first_check_in', { star: 1 })).toEqual({});
    expect(cleanParams('offer_view', { placement: 'x'.repeat(100) }).placement).toHaveLength(40);
    expect(cleanParams('offer_view', { source: 'theme' })).toEqual({});
    expect(cleanParams('star_lit', { star: Number.NaN })).toEqual({});
  });

  it('honours the remote kill switch and drop list', () => {
    expect(eventEnabled('star_lit', remote())).toBe(true);
    expect(eventEnabled('star_lit', remote({ analytics_enabled: false }))).toBe(false);
    expect(eventEnabled('star_lit', remote({ analytics_disabled_events: 'theme_selected, star_lit' }))).toBe(false);
    expect(eventEnabled('offer_view', remote({ analytics_disabled_events: 'star_lit' }))).toBe(true);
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

  it('sends each star event once, even when a habit is unchecked and rechecked', () => {
    const first = starEvents(0, 1);
    expect(first.events.map((e) => e.name)).toEqual(['first_check_in', 'star_lit', 'milestone_reached']);
    // Unchecked (stars back to 0), then checked again: the mark stays at 1, so nothing new is sent.
    expect(starEvents(first.trackedStars, 0)).toEqual({ events: [], trackedStars: 1 });
    expect(starEvents(first.trackedStars, 1).events).toEqual([]);
    const next = starEvents(1, 3);
    expect(next.events.map((e) => `${e.name}:${e.star}`)).toEqual(['star_lit:2', 'star_lit:3']);
    expect(next.trackedStars).toBe(3);
    expect(starEvents(74, 80).trackedStars).toBe(75);
  });

  it('allow-lists the Pass screen source', () => {
    expect(passSource(undefined)).toBe('direct');
    expect(passSource('today_card')).toBe('today_card');
    expect(passSource('share')).toBe('share');
    expect(passSource('settings')).toBe('settings');
    expect(passSource(['theme'])).toBe('theme');
    expect(passSource('anything-from-a-link')).toBe('other');
  });

  it('reads the purchases kill switch', () => {
    expect(REMOTE_DEFAULTS.purchases_enabled).toBe(true);
    const read = readRemote((key) =>
      key === 'purchases_enabled' ? { asString: () => 'false', asBoolean: () => false } : undefined,
    );
    expect(read.purchases_enabled).toBe(false);
  });

  it('uses the shared Pass funnel event names', () => {
    const names = Object.keys(EVENTS);
    for (const e of [
      'offer_view',
      'offer_tap',
      'purchase_start',
      'purchase_success',
      'purchase_fail',
      'restore_success',
    ])
      expect(names).toContain(e);
    expect(names.filter((n) => n.startsWith('pass_'))).toEqual([]);
  });

  it('adds product_id and app_version to every funnel event, and keeps them through cleanParams', () => {
    const ctx = { productId: 'starglow_pass', appVersion: '1.0.0' };
    for (const name of FUNNEL_EVENTS) {
      const out = cleanParams(name, withFunnelParams(name, { placement: 'theme' }, ctx));
      expect(out).toMatchObject({ placement: 'theme', product_id: 'starglow_pass', app_version: '1.0.0' });
    }
    expect(withFunnelParams('star_lit', { star: 1 }, ctx)).toEqual({ star: 1 });
  });
});
