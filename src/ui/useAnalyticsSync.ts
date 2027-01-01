import { useEffect } from 'react';

import { computeProgress } from '../domain/challenge';
import { toDayKey } from '../domain/dates';
import { starEvents } from '../domain/analytics';
import { initRemoteConfig, track } from '../services/analytics';
import { useStarglow } from '../store/useStarglow';

type State = ReturnType<typeof useStarglow.getState>;

/**
 * Startup Remote Config fetch, plus star events derived from the store so every way of lighting a
 * star (checklist, marks, past days) counts. A persisted high-water mark (`trackedStars`) makes each
 * star fire once per challenge, even after unchecking and rechecking a habit or relaunching.
 */
export function useAnalyticsSync() {
  const hydrated = useStarglow((s) => s.hydrated);

  useEffect(() => {
    if (!hydrated) return;
    initRemoteConfig().catch(() => {});
    const check = (s: State) => {
      if (!s.challenge) return;
      const stars = computeProgress(s.challenge, s.days, toDayKey(new Date())).stars;
      if (stars <= s.trackedStars) return;
      const { events, trackedStars } = starEvents(s.trackedStars, stars);
      s.setTrackedStars(trackedStars);
      for (const e of events) track(e.name, { star: e.star });
    };
    check(useStarglow.getState());
    return useStarglow.subscribe(check);
  }, [hydrated]);
}
