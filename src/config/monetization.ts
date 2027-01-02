/**
 * Starglow Pass settings from the Monetization plan (AIN-180). Kept in one file so the
 * product ID, milestones and copy can change without touching logic.
 * The price ($12.99, $9.99 launch week) is set in Play Console; the app only shows the
 * localized price the store returns.
 */
export const PASS_PRODUCT_ID = 'starglow_pass';

/**
 * What the Pass unlocks, in the order the paywall lists them. Daily check-ins stay free.
 * Only `ready` items are shown, so the paywall never sells a feature that isn't built yet.
 */
export const PASS_UNLOCKS = [
  {
    icon: 'camera',
    title: 'Photos and time-lapse',
    body: 'Add a photo to any day and watch your 75 days play back.',
    ready: false,
  },
  { icon: 'droplet', title: 'Sky themes', body: 'Dawn, aurora and ember skies for your constellation.', ready: true },
  { icon: 'feather', title: 'Milestone reflections', body: 'Guided prompts at Day 7, 25, 50 and 75.', ready: false },
  {
    icon: 'award',
    title: 'Your certificate',
    body: 'A keepsake certificate when your constellation is complete.',
    ready: false,
  },
  { icon: 'plus-circle', title: 'More of your own habits', body: 'Up to 12 custom habits instead of 3.', ready: true },
] as const;

/**
 * Star counts at which Today may show the Pass card on its own (never before the first star).
 * Remote Config `pass_offer_milestones` can override these; this is the in-app default.
 */
export const PASS_OFFER_MILESTONES: readonly number[] = [7, 70];

/** After this many dismissals of the automatic card, only tap-triggered offers remain. */
export const PASS_AUTO_OFFER_MAX_DISMISSALS = 2;

export const READY_UNLOCKS = PASS_UNLOCKS.filter((u) => u.ready);
