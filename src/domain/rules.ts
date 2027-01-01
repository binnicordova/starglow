export type RuleKind = 'check' | 'water' | 'reading';

export interface Rule {
  id: string;
  label: string;
  kind: RuleKind;
  /** Glasses of water or pages to read. Only for counter rules. */
  target?: number;
}

export type PresetId = 'soft' | 'medium' | 'hard' | 'custom';

export interface Preset {
  id: Exclude<PresetId, 'custom'>;
  title: string;
  blurb: string;
  rules: Rule[];
}

export const PRESETS: readonly Preset[] = [
  {
    id: 'soft',
    title: 'Soft',
    blurb: 'Gentle habits for a calmer start.',
    rules: [
      { id: 'water', label: 'Drink water', kind: 'water', target: 6 },
      { id: 'reading', label: 'Read', kind: 'reading', target: 5 },
      { id: 'move', label: 'Move for 20 minutes', kind: 'check' },
      { id: 'calm', label: 'Five quiet minutes', kind: 'check' },
    ],
  },
  {
    id: 'medium',
    title: 'Medium',
    blurb: 'A steady routine with a little stretch.',
    rules: [
      { id: 'water', label: 'Drink water', kind: 'water', target: 8 },
      { id: 'reading', label: 'Read', kind: 'reading', target: 10 },
      { id: 'move', label: 'Move for 30 minutes', kind: 'check' },
      { id: 'meal', label: 'One nourishing meal', kind: 'check' },
      { id: 'calm', label: 'Ten quiet minutes', kind: 'check' },
    ],
  },
  {
    id: 'hard',
    title: 'Hard',
    blurb: 'Your most ambitious 75 days.',
    rules: [
      { id: 'water', label: 'Drink water', kind: 'water', target: 10 },
      { id: 'reading', label: 'Read', kind: 'reading', target: 20 },
      { id: 'move', label: 'Move for 45 minutes', kind: 'check' },
      { id: 'meal', label: 'Nourishing meals all day', kind: 'check' },
      { id: 'screens', label: 'No screens for the first hour', kind: 'check' },
      { id: 'calm', label: 'Ten quiet minutes', kind: 'check' },
      { id: 'sleep', label: 'In bed on time', kind: 'check' },
    ],
  },
];

/** Free users may add this many custom rules; the Starglow Pass lifts the limit. */
export const FREE_CUSTOM_RULE_LIMIT = 3;
export const PASS_CUSTOM_RULE_LIMIT = 12;
export const MAX_RULE_LABEL = 60;
export const MAX_COUNTER_TARGET = 50;

export function presetRules(id: PresetId): Rule[] {
  const preset = PRESETS.find((p) => p.id === id);
  return preset ? preset.rules.map((r) => ({ ...r })) : [];
}

export function sanitizeRules(input: unknown): Rule[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<string>();
  const rules: Rule[] = [];
  for (const raw of input) {
    if (!raw || typeof raw !== 'object') continue;
    const { id, label, kind, target } = raw as Record<string, unknown>;
    if (typeof id !== 'string' || !id || seen.has(id)) continue;
    if (typeof label !== 'string' || !label.trim()) continue;
    if (kind !== 'check' && kind !== 'water' && kind !== 'reading') continue;
    const rule: Rule = { id: id.slice(0, 40), label: label.trim().slice(0, MAX_RULE_LABEL), kind };
    if (kind !== 'check') {
      const t = typeof target === 'number' && Number.isFinite(target) ? Math.round(target) : 1;
      rule.target = Math.min(MAX_COUNTER_TARGET, Math.max(1, t));
    }
    seen.add(rule.id);
    rules.push(rule);
    if (rules.length >= 20) break;
  }
  return rules;
}
