import { Challenge, DayEntry, DayMark, Days } from './challenge';
import { DayKey, isDayKey } from './dates';
import { MAX_COUNTER_TARGET, PRESETS, PresetId, sanitizeRules } from './rules';
import type { Reminder } from '../store/useStarglow';

export const BACKUP_FORMAT = 'starglow-backup';
export const BACKUP_VERSION = 1;
/** Far above any real 75-day backup; guards against picking a huge unrelated file. */
export const MAX_BACKUP_BYTES = 1_000_000;
const MAX_NOTE = 500;
const MAX_DAYS = 400;

export interface BackupData {
  challenge: Challenge | null;
  days: Days;
  reminder: Reminder | null;
}

export type ParseResult = { ok: true; data: BackupData } | { ok: false; reason: 'not-starglow' | 'newer' | 'invalid' };

/**
 * The file people keep. Pass ownership is deliberately left out: purchases are restored
 * from the store, never from a file someone could edit.
 */
export function serializeBackup(data: BackupData, exportedAt: Date): string {
  return JSON.stringify(
    {
      format: BACKUP_FORMAT,
      version: BACKUP_VERSION,
      exportedAt: exportedAt.toISOString(),
      challenge: data.challenge,
      days: data.days,
      reminder: data.reminder,
    },
    null,
    2,
  );
}

export function backupFileName(today: DayKey): string {
  return `starglow-backup-${today}.json`;
}

function sanitizeReminder(raw: unknown): Reminder | null {
  if (!raw || typeof raw !== 'object') return null;
  const { hour, minute } = raw as Record<string, unknown>;
  if (!Number.isInteger(hour) || !Number.isInteger(minute)) return null;
  const h = hour as number;
  const m = minute as number;
  return h >= 0 && h <= 23 && m >= 0 && m <= 59 ? { hour: h, minute: m } : null;
}

const clampCount = (v: unknown) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(MAX_COUNTER_TARGET * 2, Math.round(v))) : 0;

function sanitizeDay(raw: unknown): DayEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const checked = Array.isArray(r.checked)
    ? [...new Set(r.checked.filter((id): id is string => typeof id === 'string').map((id) => id.slice(0, 40)))]
    : [];
  const entry: DayEntry = {
    checked,
    water: clampCount(r.water),
    reading: clampCount(r.reading),
    note: typeof r.note === 'string' ? r.note.slice(0, MAX_NOTE) : '',
  };
  if (r.mark === 'flex' || r.mark === 'rest') entry.mark = r.mark as DayMark;
  return entry;
}

function sanitizeChallenge(raw: unknown): Challenge | null | undefined {
  if (raw === null) return null;
  if (!raw || typeof raw !== 'object') return undefined;
  const r = raw as Record<string, unknown>;
  if (!PRESETS.some((p) => p.id === r.presetId) || !isDayKey(r.startDate)) return undefined;
  const rules = sanitizeRules(r.rules);
  if (rules.length === 0) return undefined;
  const challenge: Challenge = { presetId: r.presetId as PresetId, rules, startDate: r.startDate };
  if (typeof r.constellationName === 'string' && r.constellationName.trim()) {
    challenge.constellationName = r.constellationName.trim().slice(0, 40);
  }
  if (isDayKey(r.finishedOn)) challenge.finishedOn = r.finishedOn;
  return challenge;
}

/** Reads a backup file's text. Never throws; anything unrecognised is rejected, not guessed. */
export function parseBackup(text: string): ParseResult {
  if (text.length > MAX_BACKUP_BYTES) return { ok: false, reason: 'invalid' };
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, reason: 'not-starglow' };
  }
  if (!raw || typeof raw !== 'object') return { ok: false, reason: 'not-starglow' };
  const r = raw as Record<string, unknown>;
  if (r.format !== BACKUP_FORMAT) return { ok: false, reason: 'not-starglow' };
  if (typeof r.version !== 'number' || !Number.isInteger(r.version) || r.version < 1) {
    return { ok: false, reason: 'invalid' };
  }
  if (r.version > BACKUP_VERSION) return { ok: false, reason: 'newer' };

  const challenge = sanitizeChallenge(r.challenge);
  if (challenge === undefined) return { ok: false, reason: 'invalid' };
  return {
    ok: true,
    data: { challenge, days: sanitizeDays(challenge, r.days), reminder: sanitizeReminder(r.reminder) },
  };
}

function sanitizeDays(challenge: Challenge | null, raw: unknown): Days {
  const days: Days = {};
  if (challenge && raw && typeof raw === 'object' && !Array.isArray(raw)) {
    for (const [key, value] of Object.entries(raw as Record<string, unknown>).slice(0, MAX_DAYS)) {
      if (!isDayKey(key)) continue;
      const entry = sanitizeDay(value);
      if (entry) days[key] = entry;
    }
  }
  return days;
}

/**
 * Cleans the app's own saved state on load with the same rules as an import. Never throws:
 * an unreadable challenge becomes "no challenge" (back to onboarding) instead of a launch crash.
 */
export function sanitizeSavedData(raw: unknown): BackupData {
  const r = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const challenge = sanitizeChallenge(r.challenge ?? null) ?? null;
  return { challenge, days: sanitizeDays(challenge, r.days), reminder: sanitizeReminder(r.reminder) };
}

export function importErrorMessage(reason: 'not-starglow' | 'newer' | 'invalid'): string {
  if (reason === 'newer') return 'This backup comes from a newer version of Starglow. Update the app, then try again.';
  if (reason === 'invalid') return 'This backup looks damaged, so nothing was changed.';
  return "That file isn't a Starglow backup, so nothing was changed.";
}
