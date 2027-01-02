import { PASS_OFFER_MILESTONES } from './monetization';

/** Sent on every Pass funnel event (revenue-plan on AIN-202). `track()` fills them in. */
export const FUNNEL_PARAMS = ['product_id', 'app_version'] as const;

/** The shared Pass funnel, same names as Trophy Lake (AIN-200). */
export const FUNNEL_EVENTS = [
  'offer_view',
  'offer_tap',
  'purchase_start',
  'purchase_success',
  'purchase_cancel',
  'purchase_fail',
  'restore_success',
] as const;

/**
 * Analytics events and Remote Config keys (AIN-180 event plan). Kept in one file so event
 * names, allowed params and remote defaults can change without touching screens.
 * Params are small enums or counts only: never notes, habit text or constellation names.
 */
export const EVENTS = {
  onboarding_complete: ['preset', 'rule_count', 'start', 'reminder'],
  first_check_in: [],
  star_lit: ['star'],
  milestone_reached: ['star'],
  constellation_named: [],
  share_card: ['kind', 'star'],
  invite_sent: ['preset'],
  invite_joined: ['preset', 'rule_count'],
  reminder_set: ['on'],
  backup_exported: [],
  backup_restored: [],
  // Pass funnel, same names as Trophy Lake (AIN-200): offer_view > offer_tap > purchase_start >
  // purchase_success | purchase_fail > restore_success.
  offer_view: ['placement', 'star', ...FUNNEL_PARAMS],
  offer_tap: ['placement', 'star', ...FUNNEL_PARAMS],
  purchase_start: ['placement', ...FUNNEL_PARAMS],
  purchase_success: ['placement', ...FUNNEL_PARAMS],
  purchase_cancel: ['placement', ...FUNNEL_PARAMS],
  purchase_fail: ['placement', 'reason', ...FUNNEL_PARAMS],
  restore_success: ['placement', 'owned', ...FUNNEL_PARAMS],
  theme_selected: ['theme'],
} as const satisfies Record<string, readonly string[]>;

export type EventName = keyof typeof EVENTS;
export type EventParams = Record<string, string | number | boolean>;

/** Remote Config keys with their in-app defaults, used until (and unless) a fetch succeeds. */
export const REMOTE_DEFAULTS = {
  /**
   * Kill switch for real purchases. Set `false` in Remote Config (or ship it in an EAS Update) to
   * turn purchases off: the offer card and Buy/Restore hide, no store calls are made, and a Pass
   * already owned stays owned.
   */
  purchases_enabled: true,
  /** Kill switch for every `track()` call. */
  analytics_enabled: true,
  /** Comma-separated event names to drop, e.g. "star_lit,theme_selected". */
  analytics_disabled_events: '',
  /** Comma-separated sky theme ids offered in the picker. Night is always kept. */
  sky_themes: 'night,dawn,aurora,ember',
  /** Comma-separated star counts where Today may show the Pass card. */
  pass_offer_milestones: PASS_OFFER_MILESTONES.join(','),
} as const;

export type RemoteKey = keyof typeof REMOTE_DEFAULTS;
export type RemoteValues = { [K in RemoteKey]: (typeof REMOTE_DEFAULTS)[K] extends boolean ? boolean : string };

/** Offer placements: where the Pass screen was opened from. Anything else (e.g. a crafted deep link) is sent as `other`. */
export const PASS_SOURCES = ['direct', 'today_card', 'theme', 'share', 'settings'] as const;
