import Feather from '@expo/vector-icons/Feather';
import { Redirect, router } from 'expo-router';
import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CHALLENGE_LENGTH, computeProgress } from '../domain/challenge';

import { formatDay } from '../domain/onboarding';
import { cleanConstellationName, MAX_CONSTELLATION_NAME } from '../domain/sky';
import { useStarglow } from '../store/useStarglow';
import { PrimaryButton } from '../ui/controls';
import { Sky } from '../ui/Sky';
import { colors, radius, space, TOUCH, type } from '../ui/theme';
import { useToday } from '../ui/useToday';
import { ThemePicker } from '../ui/ThemePicker';
import { useSkyTheme } from '../ui/useSkyTheme';
import { track } from '../services/analytics';

export default function SkyScreen() {
  const today = useToday();
  const challenge = useStarglow((s) => s.challenge);
  const days = useStarglow((s) => s.days);
  const nameConstellation = useStarglow((s) => s.nameConstellation);
  const [draft, setDraft] = useState('');
  const [size, setSize] = useState(0);
  const skyTheme = useSkyTheme();

  const progress = useMemo(
    () => (challenge ? computeProgress(challenge, days, today) : null),
    [challenge, days, today],
  );
  if (!challenge || !progress) return <Redirect href="/onboarding" />;

  const name = challenge.constellationName;
  const needsName = progress.finished && !name;
  const clean = cleanConstellationName(draft);
  const save = () => {
    if (!clean) return;
    nameConstellation(clean, progress.litDays[CHALLENGE_LENGTH - 1] ?? today);
    track('constellation_named');
    setDraft('');
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back to today"
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/today'))}
            style={styles.back}
            hitSlop={8}
          >
            <Feather name="arrow-left" size={24} color={colors.starlight} />
          </Pressable>

          <Text style={type.title} accessibilityRole="header">
            {name ?? (progress.finished ? 'Your constellation is complete' : 'Your sky')}
          </Text>
          <Text style={[type.body, styles.muted]}>
            {progress.finished
              ? `All ${CHALLENGE_LENGTH} stars lit${challenge.finishedOn ? ` on ${formatDay(challenge.finishedOn)}` : ''}.`
              : `${progress.stars} of ${CHALLENGE_LENGTH} stars lit · finish ${formatDay(progress.projectedFinish)}`}
          </Text>

          <View style={styles.skyBox} onLayout={(e) => setSize(Math.floor(e.nativeEvent.layout.width))}>
            {size > 0 ? <Sky seed={challenge.startDate} lit={progress.stars} size={size} theme={skyTheme} /> : null}
          </View>

          {needsName ? (
            <View style={styles.nameBox}>
              <Text style={type.heading}>Name your constellation</Text>
              <Text style={type.small}>75 days made this shape. It only exists in your sky.</Text>
              <TextInput
                value={draft}
                onChangeText={setDraft}
                onSubmitEditing={save}
                placeholder="e.g. The Quiet Lantern"
                placeholderTextColor={colors.mist}
                maxLength={MAX_CONSTELLATION_NAME + 10}
                returnKeyType="done"
                autoFocus
                style={styles.input}
                accessibilityLabel="Constellation name"
              />
              <PrimaryButton label="Name it" disabled={!clean} onPress={save} />
            </View>
          ) : (
            <>
              {progress.stars > 0 ? (
                <View style={styles.share}>
                  <PrimaryButton label="Share your sky" onPress={() => router.push('/share')} />
                </View>
              ) : null}
              <Stats flex={progress.flexDays} rest={progress.restDays} missed={progress.missedDays} />
              {progress.stars > 0 ? <ThemePicker /> : null}
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Stats({ flex, rest, missed }: { flex: number; rest: number; missed: number }) {
  const items = [
    { label: 'Flex days', value: flex },
    { label: 'Rest days', value: rest },
    { label: 'Days without a star', value: missed },
  ];
  return (
    <View style={styles.stats}>
      {items.map((item) => (
        <View key={item.label} style={styles.stat}>
          <Text style={type.small}>{item.label}</Text>
          <Text style={[type.body, styles.statValue]}>{item.value}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.night },
  flex: { flex: 1 },
  content: { padding: space.xl, paddingBottom: space.xxl },
  back: { width: TOUCH, height: TOUCH, justifyContent: 'center', marginLeft: -space.sm, marginBottom: space.sm },
  muted: { color: colors.mist, marginTop: space.sm },
  skyBox: { width: '100%', aspectRatio: 1, marginTop: space.xl },
  share: { marginTop: space.xl },
  nameBox: { gap: space.md, marginTop: space.xl },
  input: {
    minHeight: TOUCH,
    paddingHorizontal: space.lg,
    borderRadius: radius.sm,
    backgroundColor: colors.dusk,
    color: colors.starlight,
    fontSize: 18,
  },
  stats: { marginTop: space.xl, borderTopWidth: 1, borderTopColor: colors.dusk },
  stat: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: TOUCH,
    borderBottomWidth: 1,
    borderBottomColor: colors.dusk,
  },
  statValue: { fontVariant: ['tabular-nums'], fontWeight: '600' },
});
