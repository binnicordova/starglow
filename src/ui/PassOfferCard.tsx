import Feather from '@expo/vector-icons/Feather';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { PASS_AUTO_OFFER_MAX_DISMISSALS } from '../config/monetization';
import { DayKey } from '../domain/dates';
import { offerMilestones } from '../domain/analytics';
import { shouldAutoOffer, shouldShowOfferCard } from '../domain/pass';
import { useStarglow } from '../store/useStarglow';
import { Chip } from './controls';
import { colors, radius, space, TOUCH, type } from './theme';
import { track, useRemoteConfig } from '../services/analytics';

/**
 * The only automatic Pass prompt: a dismissible card on Today, shown after a milestone star
 * is lit, at most once a day, never before the first star and never to owners.
 */
export function PassOfferCard({
  stars,
  todayComplete,
  today,
}: {
  stars: number;
  todayComplete: boolean;
  today: DayKey;
}) {
  const passOwned = useStarglow((s) => s.passOwned);
  const lastOfferDay = useStarglow((s) => s.lastPassOfferDay);
  const markPassOffered = useStarglow((s) => s.markPassOffered);
  const remote = useRemoteConfig();
  const milestones = offerMilestones(remote);
  const dismissals = useStarglow((s) => s.passOfferDismissals);
  const dismissedDay = useStarglow((s) => s.passOfferDismissedDay);
  const dismissPassOffer = useStarglow((s) => s.dismissPassOffer);

  const eligible = shouldAutoOffer({
    passOwned: passOwned || !remote.purchases_enabled,
    stars,
    todayComplete,
    lastOfferDay,
    today,
    milestones,
    dismissals,
    maxDismissals: PASS_AUTO_OFFER_MAX_DISMISSALS,
  });

  // Recording the day is what keeps it to one automatic prompt a day; the card then stays
  // for the rest of that day rather than flickering away, unless dismissed (persisted).
  useEffect(() => {
    if (!eligible) return;
    markPassOffered(today);
    track('offer_view', { placement: 'today_card', star: stars });
  }, [eligible, markPassOffered, today, stars]);

  if (
    !shouldShowOfferCard({
      passOwned: passOwned || !remote.purchases_enabled,
      stars,
      eligible,
      lastOfferDay,
      dismissedDay,
      today,
    })
  )
    return null;

  return (
    <View style={styles.card} accessibilityLiveRegion="polite">
      <View style={styles.header}>
        <Text style={[type.heading, styles.title]}>{stars} stars lit. Make this sky yours.</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Dismiss"
          onPress={() => dismissPassOffer(today)}
          style={styles.dismiss}
          hitSlop={8}
        >
          <Feather name="x" size={20} color={colors.mist} />
        </Pressable>
      </View>
      <Text style={type.small}>The Starglow Pass adds sky themes and more of your own habits. One purchase.</Text>
      <View style={styles.row}>
        <Chip
          label="See the Pass"
          icon="star"
          role="button"
          selected={false}
          onPress={() => {
            track('offer_tap', { placement: 'today_card', star: stars });
            router.push({ pathname: '/pass', params: { source: 'today_card' } });
          }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: space.sm,
    marginTop: space.xl,
    padding: space.lg,
    borderRadius: radius.md,
    backgroundColor: colors.dusk,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  title: { flex: 1 },
  dismiss: { width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center', marginRight: -space.md },
  row: { flexDirection: 'row' },
});
