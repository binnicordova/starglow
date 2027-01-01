import { Fraunces_400Regular_Italic, Fraunces_600SemiBold, useFonts } from '@expo-google-fonts/fraunces';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { useStarglow } from '../store/useStarglow';
import { colors } from '../ui/theme';
import { useReminderSync } from '../ui/useReminderSync';
import { usePassSync } from '../ui/usePassSync';
import { useAnalyticsSync } from '../ui/useAnalyticsSync';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({ Fraunces_600SemiBold, Fraunces_400Regular_Italic });
  const hydrated = useStarglow((s) => s.hydrated);
  useReminderSync();
  usePassSync();
  useAnalyticsSync();
  // A missing font never blocks startup: fall back to the system face.
  const ready = hydrated && (fontsLoaded || Boolean(fontError));

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  if (!ready) return null;

  return (
    <>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.night } }} />
    </>
  );
}
