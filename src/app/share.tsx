import Feather from '@expo/vector-icons/Feather';
import * as Sharing from 'expo-sharing';
import { Redirect, router } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { captureRef } from 'react-native-view-shot';

import { computeProgress } from '../domain/challenge';
import { cardKind, challengeLink, inviteMessage } from '../domain/share';
import { useStarglow } from '../store/useStarglow';
import { Chip, PrimaryButton, TextLink } from '../ui/controls';
import { CardRef, ShareCard } from '../ui/ShareCard';
import { colors, space, TOUCH, type } from '../ui/theme';
import { useToday } from '../ui/useToday';
import { track } from '../services/analytics';

export default function ShareScreen() {
  const today = useToday();
  const challenge = useStarglow((s) => s.challenge);
  const days = useStarglow((s) => s.days);
  const card = useRef<CardRef>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shared, setShared] = useState(false);
  const passOwned = useStarglow((s) => s.passOwned);

  const progress = useMemo(
    () => (challenge ? computeProgress(challenge, days, today) : null),
    [challenge, days, today],
  );
  if (!challenge || !progress) return <Redirect href="/onboarding" />;

  const shareImage = async () => {
    setError(null);
    setBusy(true);
    try {
      if (!(await Sharing.isAvailableAsync())) throw new Error('unavailable');
      const uri = await captureRef(card, { format: 'png', quality: 1, result: 'tmpfile' });
      await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'Share your sky' });
      track('share_card', { kind: cardKind(progress.stars), star: progress.stars });
      setShared(true);
    } catch {
      setError("Couldn't open sharing. Try again, or use Challenge a friend to send a link.");
    } finally {
      setBusy(false);
    }
  };

  const challengeFriend = () => {
    const link = challengeLink(challenge.presetId, challenge.rules);
    Share.share({ message: inviteMessage(link, progress.stars) })
      .then((r) => {
        if (r.action === Share.sharedAction) track('invite_sent', { preset: challenge.presetId });
      })
      .catch(() => {});
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/today'))}
          style={styles.close}
          hitSlop={8}
        >
          <Feather name="x" size={24} color={colors.starlight} />
        </Pressable>
        <Text style={type.title} accessibilityRole="header">
          Share your sky
        </Text>

        <View style={styles.cardWrap}>
          <ShareCard
            ref={card}
            seed={challenge.startDate}
            stars={progress.stars}
            constellationName={challenge.constellationName}
          />
        </View>

        <PrimaryButton label={busy ? 'Preparing…' : 'Share image'} disabled={busy} onPress={shareImage} />
        {error ? (
          <Text style={[type.small, styles.error]} accessibilityLiveRegion="polite">
            {error}
          </Text>
        ) : null}
        {shared && !passOwned ? (
          <TextLink
            label="Make this sky yours with the Starglow Pass"
            icon="star"
            onPress={() => router.push({ pathname: '/pass', params: { source: 'share' } })}
          />
        ) : null}

        <View style={styles.friend}>
          <Text style={type.heading}>Challenge a friend</Text>
          <Text style={type.small}>
            Send a link that opens the same habits in Starglow, with a Google Play link for friends who don&apos;t have
            it yet.
          </Text>
          <View style={styles.row}>
            <Chip label="Send the link" icon="send" role="button" selected={false} onPress={challengeFriend} />
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.night },
  content: { padding: space.xl, gap: space.lg },
  close: { width: TOUCH, height: TOUCH, justifyContent: 'center', marginLeft: -space.sm },
  cardWrap: { alignItems: 'center', marginVertical: space.md },
  error: { color: colors.danger },
  friend: { gap: space.sm, marginTop: space.xl },
  row: { flexDirection: 'row', marginTop: space.sm },
});
