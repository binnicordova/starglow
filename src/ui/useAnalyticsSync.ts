import { useEffect } from 'react';

import { CHALLENGE_LENGTH, computeProgress } from '../domain/challenge';
import { toDayKey } from '../domain/dates';
import { isMilestone } from '../domain/sky';
import { initRemoteConfig, track } from '../services/analytics';
import { useStarglow } from '../store/useStarglow';

/**
 * Startup Remote Config fetch, plus star events derived from the store so every way of lighting
 * a star (checklist, marks, past days) is counted once, without wiring each control.
 */
export function useAnalyticsSync() {
  const hydrated = useStarglow((s) => s.hydrated);

  useEffect(() => {
    if (!hydrated) return;
    initRemoteConfig().catch(() => {});
    const starsOf = (s: ReturnType<typeof useStarglow.getState>) =>
      s.challenge ? computeProgress(s.challenge, s.days, toDayKey(new Date())).stars : 0;
    let last = starsOf(useStarglow.getState());
    let lastChallenge = useStarglow.getState().challenge;
    return useStarglow.subscribe((s) => {
      const stars = starsOf(s);
      const sameChallenge =
        s.challenge?.startDate === lastChallenge?.startDate && Boolean(s.challenge) === Boolean(lastChallenge);
      if (sameChallenge && stars > last && stars <= CHALLENGE_LENGTH) {
        if (stars === 1) track('first_check_in');
        track('star_lit', { star: stars });
        if (isMilestone(stars)) track('milestone_reached', { star: stars });
      }
      last = stars;
      lastChallenge = s.challenge;
    });
  }, [hydrated]);
}
