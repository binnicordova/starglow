import Feather from '@expo/vector-icons/Feather';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackupData, importErrorMessage } from '../domain/backup';
import { exportBackup, pickBackup } from '../services/backup';
import { useStarglow } from '../store/useStarglow';
import { PrimaryButton, Section, TextLink } from '../ui/controls';
import { colors, space, TOUCH, type } from '../ui/theme';
import { useToday } from '../ui/useToday';
import { track } from '../services/analytics';

type Message = { tone: 'error'; text: string } | null;

export default function DataScreen() {
  const today = useToday();
  const hasChallenge = useStarglow((s) => s.challenge !== null);
  const replaceAll = useStarglow((s) => s.replaceAll);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<Message>(null);
  // Never before the first check-in: the row appears once a star has been lit (or the Pass is owned).
  const showPass = useStarglow((s) => s.passOwned || (s.challenge !== null && s.trackedStars > 0));

  const onExport = async () => {
    setMessage(null);
    setBusy(true);
    try {
      const { challenge, days, reminder } = useStarglow.getState();
      await exportBackup({ challenge, days, reminder }, today);
      track('backup_exported');
    } catch {
      setMessage({ tone: 'error', text: "Couldn't open sharing to save the file. Try again." });
    } finally {
      setBusy(false);
    }
  };

  const apply = (data: BackupData) => {
    replaceAll(data);
    track('backup_restored');
    // Reset the stack so Back can't return to onboarding (whose Start would wipe the restore).
    // The index route then sends people to Today, or to onboarding if the backup had no challenge.
    if (router.canDismiss()) router.dismissAll();
    router.replace('/');
  };

  const onImport = async () => {
    setMessage(null);
    setBusy(true);
    try {
      const result = await pickBackup();
      if (!result) return;
      if (!result.ok) {
        setMessage({ tone: 'error', text: importErrorMessage(result.reason) });
        return;
      }
      if (!hasChallenge) {
        apply(result.data);
        return;
      }
      Alert.alert(
        'Replace your current challenge?',
        'Your stars on this phone are replaced by the ones in the backup.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Replace', style: 'destructive', onPress: () => apply(result.data) },
        ],
      );
    } catch {
      setMessage({ tone: 'error', text: "Couldn't read that file, so nothing was changed." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          style={styles.close}
          hitSlop={8}
        >
          <Feather name="x" size={24} color={colors.starlight} />
        </Pressable>
        <Text style={type.title} accessibilityRole="header">
          Your data
        </Text>
        <Text style={[type.body, styles.muted]}>
          Everything stays on this phone. Save a backup file to keep it safe or move it to a new phone.
        </Text>

        <Section title="Back up" hint="Saves your challenge, days, notes and reminder time as one file.">
          <PrimaryButton label={busy ? 'Working…' : 'Save a backup file'} disabled={busy} onPress={onExport} />
        </Section>

        <Section title="Restore" hint="Pick a Starglow backup file. Nothing changes until you confirm.">
          <PrimaryButton label={busy ? 'Working…' : 'Restore from a file'} disabled={busy} onPress={onImport} />
        </Section>

        {showPass ? (
          <Section title="Starglow Pass" hint="Sky themes and more of your own habits. Restore it here on a new phone.">
            <TextLink
              label="See the Pass or restore a purchase"
              icon="star"
              onPress={() => router.push({ pathname: '/pass', params: { source: 'settings' } })}
            />
          </Section>
        ) : null}

        {message ? (
          <Text style={[type.small, styles.error]} accessibilityLiveRegion="polite">
            {message.text}
          </Text>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.night },
  content: { padding: space.xl, gap: space.lg },
  close: { width: TOUCH, height: TOUCH, justifyContent: 'center', marginLeft: -space.sm },
  muted: { color: colors.mist },
  error: { color: colors.danger },
});
