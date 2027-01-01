import Feather from '@expo/vector-icons/Feather';
import { Redirect, router } from 'expo-router';
import { useMemo } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CHALLENGE_LENGTH, computeProgress, DayMark, emptyDay, ruleProgress } from '../domain/challenge';
import { daysBetween } from '../domain/dates';
import { formatDay } from '../domain/onboarding';
import { MAX_NOTE, useStarglow } from '../store/useStarglow';
import { CheckRow, Chip, Counter, PrimaryButton, Section, TextLink } from '../ui/controls';
import { ReminderPicker } from '../ui/ReminderPicker';
import { Sky } from '../ui/Sky';
import { colors, radius, space, TOUCH, type } from '../ui/theme';
import { useReminderStatus } from '../ui/useReminderSync';
import { useToday } from '../ui/useToday';
import { PassOfferCard } from '../ui/PassOfferCard';
import { useSkyTheme } from '../ui/useSkyTheme';
import { track } from '../services/analytics';

const SKY_THUMB = 88;

export default function Today() {
  const today = useToday();
  const challenge = useStarglow((s) => s.challenge);
  const days = useStarglow((s) => s.days);
  const toggleRule = useStarglow((s) => s.toggleRule);
  const setCounter = useStarglow((s) => s.setCounter);
  const setNote = useStarglow((s) => s.setNote);
  const setMark = useStarglow((s) => s.setMark);
  const reminder = useStarglow((s) => s.reminder);
  const setReminder = useStarglow((s) => s.setReminder);
  const reminderStatus = useReminderStatus((s) => s.status);
  const skyTheme = useSkyTheme();

  const progress = useMemo(
    () => (challenge ? computeProgress(challenge, days, today) : null),
    [challenge, days, today],
  );

  if (!challenge || !progress) return <Redirect href="/onboarding" />;

  const entry = days[today] ?? emptyDay();
  const notStarted = daysBetween(today, challenge.startDate) > 0;
  const { done, total } = ruleProgress(challenge.rules, entry);
  const toggleMark = (mark: DayMark) => setMark(today, entry.mark === mark ? undefined : mark);

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <View style={styles.headerText}>
              <Text style={type.small}>
                {progress.stars} of {CHALLENGE_LENGTH} stars lit
              </Text>
              <Text style={type.title} accessibilityRole="header">
                {notStarted ? `Day 1 starts ${formatDay(challenge.startDate)}` : `Day ${progress.dayNumber}`}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open your sky"
              onPress={() => router.push('/sky')}
              style={({ pressed }) => [styles.skyThumb, pressed && { opacity: 0.75 }]}
            >
              <Sky seed={challenge.startDate} lit={progress.stars} size={SKY_THUMB} theme={skyTheme} />
            </Pressable>
          </View>

          {progress.finished && !challenge.constellationName ? (
            <View style={styles.finishBox}>
              <Text style={type.heading}>All {CHALLENGE_LENGTH} stars are lit</Text>
              <PrimaryButton label="Name your constellation" onPress={() => router.push('/sky')} />
            </View>
          ) : null}

          <StatusLine
            complete={progress.todayComplete}
            mark={entry.mark}
            done={done}
            total={total}
            finish={formatDay(progress.projectedFinish)}
          />

          {progress.todayComplete ? (
            <View style={styles.shareRow}>
              <Chip
                label="Share your sky"
                icon="share-2"
                role="button"
                selected={false}
                onPress={() => router.push('/share')}
              />
            </View>
          ) : null}

          <PassOfferCard stars={progress.stars} todayComplete={progress.todayComplete} today={today} />

          {notStarted ? (
            <Text style={[type.body, styles.muted]}>
              Your habits are ready. Come back on {formatDay(challenge.startDate)} to light your first star.
            </Text>
          ) : (
            <>
              <Section title="Today's habits">
                {challenge.rules.map((rule) =>
                  rule.kind === 'check' ? (
                    <CheckRow
                      key={rule.id}
                      label={rule.label}
                      checked={entry.checked.includes(rule.id)}
                      onPress={() => toggleRule(today, rule.id)}
                    />
                  ) : (
                    <Counter
                      key={rule.id}
                      label={rule.label}
                      unit={rule.kind === 'water' ? 'glasses' : 'pages'}
                      value={entry[rule.kind]}
                      target={rule.target ?? 1}
                      onChange={(value) => setCounter(today, rule.kind as 'water' | 'reading', value)}
                    />
                  ),
                )}
              </Section>

              <Section title="Note">
                <TextInput
                  value={entry.note}
                  onChangeText={(text) => setNote(today, text)}
                  placeholder="How did today feel?"
                  placeholderTextColor={colors.mist}
                  multiline
                  maxLength={MAX_NOTE}
                  style={styles.note}
                  accessibilityLabel="Note for today"
                />
              </Section>

              <Section
                title="Need a pause?"
                hint="A flex or rest day lights no star and moves your finish date by one day. Nothing resets."
              >
                <View style={styles.chips}>
                  <Chip
                    label="Flex day"
                    icon="wind"
                    role="switch"
                    selected={entry.mark === 'flex'}
                    onPress={() => toggleMark('flex')}
                  />
                  <Chip
                    label="Rest day"
                    icon="moon"
                    role="switch"
                    selected={entry.mark === 'rest'}
                    onPress={() => toggleMark('rest')}
                  />
                </View>
              </Section>
            </>
          )}

          {progress.finished ? null : (
            <Section
              title="Daily reminder"
              hint={
                reminder && reminderStatus === 'denied'
                  ? 'Notifications are off for Starglow. Turn them on in your phone settings to get this reminder.'
                  : 'One gentle nudge a day, at the time you pick.'
              }
            >
              <ReminderPicker
                value={reminder}
                onChange={(r) => {
                  setReminder(r);
                  track('reminder_set', { on: r !== null });
                }}
              />
            </Section>
          )}

          {progress.missedDays > 0 ? (
            <Text style={[type.small, styles.missed]}>
              {progress.missedDays === 1 ? 'One day' : `${progress.missedDays} days`} without a star so far. No restart:
              your constellation just finishes a little later.
            </Text>
          ) : null}

          <TextLink label="Back up or restore your data" icon="hard-drive" onPress={() => router.push('/data')} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function StatusLine(props: { complete: boolean; mark?: DayMark; done: number; total: number; finish: string }) {
  let icon: keyof typeof Feather.glyphMap = 'star';
  let text = `${props.done} of ${props.total} done · finish ${props.finish}`;
  let tone: string = colors.mist;
  if (props.complete) {
    text = `Star lit for today · finish ${props.finish}`;
    tone = colors.glow;
  } else if (props.mark) {
    icon = props.mark === 'flex' ? 'wind' : 'moon';
    text = `${props.mark === 'flex' ? 'Flex' : 'Rest'} day · finish ${props.finish}`;
    tone = colors.rest;
  }
  return (
    <View style={styles.status} accessibilityLiveRegion="polite">
      <Feather name={icon} size={18} color={tone} />
      <Text style={[type.body, { color: tone }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.night },
  flex: { flex: 1 },
  content: { padding: space.xl, paddingBottom: space.xxl * 2 },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  headerText: { flex: 1 },
  shareRow: { flexDirection: 'row', marginTop: space.md },
  skyThumb: {
    width: SKY_THUMB,
    height: SKY_THUMB,
    borderRadius: radius.md,
    backgroundColor: colors.dusk,
    overflow: 'hidden',
  },
  finishBox: {
    gap: space.md,
    marginTop: space.xl,
    padding: space.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.glow,
  },
  muted: { color: colors.mist, marginTop: space.xl },
  status: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: space.md },
  note: {
    minHeight: TOUCH * 2,
    padding: space.lg,
    borderRadius: radius.sm,
    backgroundColor: colors.dusk,
    color: colors.starlight,
    fontSize: 16,
    textAlignVertical: 'top',
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  missed: { marginTop: space.xxl },
});
