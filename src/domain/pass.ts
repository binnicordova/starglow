import { DayKey } from './dates';
import { FREE_CUSTOM_RULE_LIMIT, PASS_CUSTOM_RULE_LIMIT } from './rules';

export interface SkyTheme {
  id: string;
  name: string;
  /** Lit stars and the constellation line. */
  glow: string;
  star: string;
  /** Unlit stars. */
  dim: string;
  pass: boolean;
}

export const SKY_THEMES: readonly SkyTheme[] = [
  { id: 'night', name: 'Night', glow: '#FFC864', star: '#FFF4DC', dim: '#B9C0E8', pass: false },
  { id: 'dawn', name: 'Dawn', glow: '#FF9FB2', star: '#FFE9EE', dim: '#C9B8E8', pass: true },
  { id: 'aurora', name: 'Aurora', glow: '#7CF0C8', star: '#E8FFF6', dim: '#9FC7E8', pass: true },
  { id: 'ember', name: 'Ember', glow: '#FF8A4C', star: '#FFE6D2', dim: '#D8B4A6', pass: true },
];

export const DEFAULT_THEME = SKY_THEMES[0]!;

/** The theme to draw: a Pass theme falls back to Night if the Pass isn't owned. */
export function themeFor(id: string | undefined, passOwned: boolean): SkyTheme {
  const theme = SKY_THEMES.find((t) => t.id === id);
  if (!theme || (theme.pass && !passOwned)) return DEFAULT_THEME;
  return theme;
}

export function customRuleLimit(passOwned: boolean): number {
  return passOwned ? PASS_CUSTOM_RULE_LIMIT : FREE_CUSTOM_RULE_LIMIT;
}

/**
 * Whether Today may show the Pass card by itself. Never before the first star, never to
 * owners, at most once a day, only on a milestone day, and not after 2 dismissals.
 */
export function shouldAutoOffer(input: {
  passOwned: boolean;
  stars: number;
  todayComplete: boolean;
  lastOfferDay: DayKey | null;
  today: DayKey;
  milestones: readonly number[];
  /** How often the automatic card was dismissed; at the cap only tap-triggered offers remain. */
  dismissals?: number;
  maxDismissals?: number;
}): boolean {
  if (input.passOwned || input.stars < 1 || !input.todayComplete) return false;
  if ((input.dismissals ?? 0) >= (input.maxDismissals ?? Infinity)) return false;
  if (input.lastOfferDay === input.today) return false;
  return input.milestones.includes(input.stars);
}

/**
 * Whether Today's Pass card is on screen. It stays for the rest of the day it was offered,
 * unless the user dismissed it that day: a dismissal sticks across app restarts.
 */
export function shouldShowOfferCard(input: {
  passOwned: boolean;
  stars: number;
  eligible: boolean;
  lastOfferDay: DayKey | null;
  dismissedDay: DayKey | null;
  today: DayKey;
}): boolean {
  if (input.passOwned || input.stars < 1) return false;
  if (input.dismissedDay === input.today) return false;
  return input.eligible || input.lastOfferDay === input.today;
}

/** True when any store purchase is a completed (or, on iOS, restored) Pass purchase. */
export function ownsPass(
  purchases: readonly { productId: string; purchaseState?: string }[],
  productId: string,
): boolean {
  return purchases.some(
    (p) => p.productId === productId && ['purchased', 'restored'].includes(p.purchaseState ?? 'purchased'),
  );
}
