import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { sanitizeSavedData } from '../domain/backup';
import { Challenge, computeProgress, DayEntry, DayMark, Days, emptyDay } from '../domain/challenge';
import { DayKey, isDayKey, toDayKey } from '../domain/dates';
import { MAX_COUNTER_TARGET, PresetId, Rule } from '../domain/rules';

export interface Reminder {
  hour: number;
  minute: number;
}

export interface StarglowState {
  challenge: Challenge | null;
  days: Days;
  reminder: Reminder | null;
  /** Cached Starglow Pass ownership; the store's purchase history is the source of truth. */
  passOwned: boolean;
  /** Chosen sky theme id; Pass themes only draw while the Pass is owned. */
  skyTheme: string;
  /** Day the Pass card last appeared by itself, to keep it to at most once a day. */
  lastPassOfferDay: DayKey | null;
  /** Day the user dismissed the Pass card, so it stays hidden for the rest of that day. */
  passOfferDismissedDay: DayKey | null;
  /** How many times the automatic Pass card was dismissed. */
  passOfferDismissals: number;
  /** Highest star count already sent to analytics for this challenge, so star events fire once. */
  trackedStars: number;
  /** Set once the persisted state has loaded, so screens don't flash onboarding. */
  hydrated: boolean;

  startChallenge: (input: { presetId: PresetId; rules: Rule[]; startDate: DayKey }) => void;
  toggleRule: (day: DayKey, ruleId: string) => void;
  setCounter: (day: DayKey, counter: 'water' | 'reading', value: number) => void;
  setNote: (day: DayKey, note: string) => void;
  setMark: (day: DayKey, mark: DayMark | undefined) => void;
  nameConstellation: (name: string, finishedOn: DayKey) => void;
  setReminder: (reminder: Reminder | null) => void;
  setPassOwned: (owned: boolean) => void;
  setSkyTheme: (id: string) => void;
  markPassOffered: (day: DayKey) => void;
  dismissPassOffer: (day: DayKey) => void;
  replaceAll: (data: { challenge: Challenge | null; days: Days; reminder: Reminder | null }) => void;
  resetChallenge: () => void;
  setTrackedStars: (n: number) => void;
}

export const MAX_NOTE = 500;

const nonNegativeInt = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);
const dayOrNull = (v: unknown): DayKey | null => (isDayKey(v) ? v : null);

/** Exported for tests. Turns whatever was saved into a valid state slice; never throws. */
export function sanitizePersisted(raw: unknown): Partial<StarglowState> {
  const r = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const { challenge, days, reminder } = sanitizeSavedData(r);
  return {
    challenge,
    days,
    reminder,
    passOwned: r.passOwned === true,
    skyTheme: typeof r.skyTheme === 'string' && r.skyTheme ? r.skyTheme : 'night',
    lastPassOfferDay: dayOrNull(r.lastPassOfferDay),
    passOfferDismissedDay: dayOrNull(r.passOfferDismissedDay),
    passOfferDismissals: nonNegativeInt(r.passOfferDismissals),
    trackedStars: challenge ? nonNegativeInt(r.trackedStars) : 0,
  };
}

const updateDay = (days: Days, day: DayKey, fn: (entry: DayEntry) => DayEntry): Days => ({
  ...days,
  [day]: fn(days[day] ?? emptyDay()),
});

export const useStarglow = create<StarglowState>()(
  persist(
    (set) => ({
      challenge: null,
      days: {},
      reminder: null,
      passOwned: false,
      skyTheme: 'night',
      lastPassOfferDay: null,
      passOfferDismissedDay: null,
      passOfferDismissals: 0,
      trackedStars: 0,
      hydrated: false,

      startChallenge: ({ presetId, rules, startDate }) =>
        set({ challenge: { presetId, rules, startDate }, days: {}, trackedStars: 0 }),

      toggleRule: (day, ruleId) =>
        set((s) => ({
          days: updateDay(s.days, day, (e) => ({
            ...e,
            checked: e.checked.includes(ruleId) ? e.checked.filter((id) => id !== ruleId) : [...e.checked, ruleId],
          })),
        })),

      setCounter: (day, counter, value) =>
        set((s) => ({
          days: updateDay(s.days, day, (e) => ({
            ...e,
            [counter]: Math.max(0, Math.min(MAX_COUNTER_TARGET * 2, Math.round(value))),
          })),
        })),

      setNote: (day, note) =>
        set((s) => ({ days: updateDay(s.days, day, (e) => ({ ...e, note: note.slice(0, MAX_NOTE) })) })),

      setMark: (day, mark) =>
        set((s) => ({
          days: updateDay(s.days, day, (e) => {
            const next = { ...e };
            if (mark) next.mark = mark;
            else delete next.mark;
            return next;
          }),
        })),

      nameConstellation: (name, finishedOn) =>
        set((s) =>
          s.challenge ? { challenge: { ...s.challenge, constellationName: name.trim().slice(0, 40), finishedOn } } : {},
        ),

      setReminder: (reminder) => set({ reminder }),
      setPassOwned: (passOwned) => set({ passOwned }),
      setSkyTheme: (skyTheme) => set({ skyTheme }),
      markPassOffered: (lastPassOfferDay) => set({ lastPassOfferDay }),
      dismissPassOffer: (passOfferDismissedDay) =>
        set((s) => ({ passOfferDismissedDay, passOfferDismissals: s.passOfferDismissals + 1 })),
      replaceAll: ({ challenge, days, reminder }) =>
        // Restored stars were lit before; only stars lit after the restore are new for analytics.
        set({
          challenge,
          days,
          reminder,
          trackedStars: challenge ? computeProgress(challenge, days, toDayKey(new Date())).stars : 0,
        }),
      resetChallenge: () => set({ challenge: null, days: {}, trackedStars: 0 }),
      setTrackedStars: (trackedStars) => set({ trackedStars }),
    }),
    {
      name: 'starglow-state',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({
        challenge,
        days,
        reminder,
        passOwned,
        skyTheme,
        lastPassOfferDay,
        passOfferDismissedDay,
        passOfferDismissals,
        trackedStars,
      }) => ({
        challenge,
        days,
        reminder,
        passOwned,
        skyTheme,
        lastPassOfferDay,
        passOfferDismissedDay,
        passOfferDismissals,
        trackedStars,
      }),
      // Saved state is untrusted (older versions, a bad write): keep only fields that validate.
      migrate: (persisted) => persisted as StarglowState,
      merge: (persisted, current) => ({ ...current, ...sanitizePersisted(persisted) }),
      onRehydrateStorage: () => () => useStarglow.setState({ hydrated: true }),
    },
  ),
);
