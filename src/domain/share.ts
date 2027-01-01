import { CHALLENGE_LENGTH } from './challenge';
import { PRESETS, PresetId, presetRules, Rule, sanitizeRules } from './rules';

export const APP_NAME = 'Starglow';
export const STORE_URL = 'https://play.google.com/store/apps/details?id=com.binnicordova.starglow';
export const LINK_BASE = 'starglow://join';

export type CardKind = 'day1' | 'weekly' | 'day75' | 'progress';

/** Day 1, every 7th star and Day 75 get their own card; any other day shares plain progress. */
export function cardKind(stars: number): CardKind {
  if (stars >= CHALLENGE_LENGTH) return 'day75';
  if (stars === 1) return 'day1';
  if (stars > 0 && stars % 7 === 0) return 'weekly';
  return 'progress';
}

export function cardTitle(stars: number, constellationName?: string): string {
  switch (cardKind(stars)) {
    case 'day75':
      return constellationName ? `Meet ${constellationName}` : '75 stars lit';
    case 'day1':
      return 'My first star';
    case 'weekly':
      return `Week ${stars / 7}`;
    default:
      return `${stars} of ${CHALLENGE_LENGTH} stars`;
  }
}

export function cardSubtitle(stars: number): string {
  switch (cardKind(stars)) {
    case 'day75':
      return 'I finished my 75-day Starglow challenge. This constellation is mine.';
    case 'day1':
      return 'Day 1 of my 75-day Starglow challenge.';
    case 'weekly':
      return `${stars} days of self-care, one star at a time.`;
    default:
      return 'One star for every day I show up.';
  }
}

type CompactRule = [label: string, kind: Rule['kind'], target?: number];

/** A link that opens the same rule set: a preset by id, or custom rules inline. */
export function challengeLink(presetId: PresetId, rules: Rule[]): string {
  if (presetId !== 'custom') return `${LINK_BASE}?p=${presetId}`;
  const compact: CompactRule[] = rules.map((r) => (r.target ? [r.label, r.kind, r.target] : [r.label, r.kind]));
  return `${LINK_BASE}?r=${encodeURIComponent(JSON.stringify(compact))}`;
}

/** Parses the query params of a challenge link. Anything invalid yields null. */
export function parseChallengeLink(params: { p?: unknown; r?: unknown }): { presetId: PresetId; rules: Rule[] } | null {
  const p = typeof params.p === 'string' ? params.p : undefined;
  if (p && PRESETS.some((preset) => preset.id === p)) {
    const presetId = p as PresetId;
    return { presetId, rules: presetRules(presetId) };
  }
  if (typeof params.r !== 'string' || params.r.length > 4000) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(params.r);
  } catch {
    try {
      parsed = JSON.parse(decodeURIComponent(params.r));
    } catch {
      return null;
    }
  }
  if (!Array.isArray(parsed)) return null;
  const counters = new Set<string>();
  const raw = parsed.map((item: unknown, i) => {
    if (!Array.isArray(item)) return null;
    const [label, kind, target] = item as unknown[];
    // Water and reading keep their fixed ids so the daily counters work; everything else is a check.
    const id = (kind === 'water' || kind === 'reading') && !counters.has(kind) ? kind : `link-${i + 1}`;
    if (id === kind) counters.add(kind as string);
    return { id, label, kind: id === kind ? kind : 'check', target };
  });
  const rules = sanitizeRules(raw);
  return rules.length ? { presetId: 'custom', rules } : null;
}

export function inviteMessage(link: string, stars: number): string {
  const lead =
    stars > 0
      ? `I've lit ${stars} of ${CHALLENGE_LENGTH} stars in my 75-day Starglow challenge.`
      : "I'm starting a 75-day Starglow challenge.";
  return `${lead} Take it with me, same habits: ${link}\n\nGet ${APP_NAME}: ${STORE_URL}`;
}
