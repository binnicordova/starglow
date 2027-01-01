import { PASS_OFFER_MILESTONES } from './monetization';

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
  pass_offer_shown: ['star'],
  pass_viewed: ['source'],
  pass_purchase_started: [],
  pass_purchased: [],
  pass_restored: ['owned'],
  theme_selected: ['theme'],
} as const satisfies Record<string, readonly string[]>;

export type EventName = keyof typeof EVENTS;
export type EventParams = Record<string, string | number | boolean>;

/** Remote Config keys with their in-app defaults, used until (and unless) a fetch succeeds. */
export const REMOTE_DEFAULTS = {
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
