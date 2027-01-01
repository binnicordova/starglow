import { router, useLocalSearchParams } from 'expo-router';
import { ReactNode, useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Rule } from '../domain/rules';
import { parseChallengeLink } from '../domain/share';
import { useStarglow } from '../store/useStarglow';
import { PrimaryButton } from '../ui/controls';
import { colors, space, type } from '../ui/theme';
import { useToday } from '../ui/useToday';
import { track } from '../services/analytics';

/** Opened by a "challenge a friend" link: starglow://join?p=medium or ?r=<custom rules>. */
export default function Join() {
  const params = useLocalSearchParams<{ p?: string; r?: string }>();
  const invite = useMemo(() => parseChallengeLink(params), [params]);
  const today = useToday();
  const hasChallenge = useStarglow((s) => s.challenge !== null);
  const startChallenge = useStarglow((s) => s.startChallenge);

  const start = () => {
    if (!invite) return;
    startChallenge({ presetId: invite.presetId, rules: invite.rules, startDate: today });
    track('invite_joined', { preset: invite.presetId, rule_count: invite.rules.length });
    router.replace('/today');
  };

  let body: ReactNode;
  if (!invite) {
    body = (
      <Text style={[type.body, styles.muted]}>
        This challenge link doesn&apos;t work. Ask your friend to send it again.
      </Text>
    );
  } else if (hasChallenge) {
    body = (
      <>
        <RuleList rules={invite.rules} />
        <Text style={[type.body, styles.muted]}>
          You already have a challenge in progress, so your stars stay as they are. To take this one later, open the
          link again after yours is finished.
        </Text>
      </>
    );
  } else {
    body = (
      <>
        <RuleList rules={invite.rules} />
        <PrimaryButton label="Start Day 1 with these habits" onPress={start} />
      </>
    );
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={type.title} accessibilityRole="header">
          A friend challenged you
        </Text>
        <Text style={[type.body, styles.muted]}>75 days, the same habits, one star for each day you finish.</Text>
        {body}
        {!invite || hasChallenge ? (
          <PrimaryButton
            label="Go to Starglow"
            onPress={() => router.replace(hasChallenge ? '/today' : '/onboarding')}
          />
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function RuleList({ rules }: { rules: Rule[] }) {
  return (
    <View style={styles.list}>
      {rules.map((rule) => (
        <Text key={rule.id} style={type.body}>
          {'•  '}
          {rule.kind === 'water'
            ? `Drink water (${rule.target} glasses)`
            : rule.kind === 'reading'
              ? `Read (${rule.target} pages)`
              : rule.label}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.night },
  content: { padding: space.xl, gap: space.lg },
  muted: { color: colors.mist },
  list: { gap: space.sm, paddingVertical: space.md },
});
