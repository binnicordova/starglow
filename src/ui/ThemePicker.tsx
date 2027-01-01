import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { SKY_THEMES } from '../domain/pass';
import { useStarglow } from '../store/useStarglow';
import { Chip, Section } from './controls';
import { useSkyTheme } from './useSkyTheme';
import { space } from './theme';
import { enabledThemeIds } from '../domain/analytics';
import { track, useRemoteConfig } from '../services/analytics';

/** Sky themes. Pass themes show a lock and open the Pass screen until it's owned. */
export function ThemePicker() {
  const current = useSkyTheme();
  const passOwned = useStarglow((s) => s.passOwned);
  const setSkyTheme = useStarglow((s) => s.setSkyTheme);
  const remote = useRemoteConfig();
  const enabled = enabledThemeIds(
    remote,
    SKY_THEMES.map((t) => t.id),
  );
  return (
    <Section title="Sky theme" hint={passOwned ? undefined : 'Dawn, Aurora and Ember come with the Starglow Pass.'}>
      <View style={styles.chips} accessibilityRole="radiogroup">
        {SKY_THEMES.filter((t) => enabled.includes(t.id)).map((theme) => {
          const locked = theme.pass && !passOwned;
          return (
            <Chip
              key={theme.id}
              label={theme.name}
              icon={locked ? 'lock' : undefined}
              selected={current.id === theme.id}
              onPress={() => {
                if (locked) {
                  router.push({ pathname: '/pass', params: { source: 'theme' } });
                  return;
                }
                setSkyTheme(theme.id);
                track('theme_selected', { theme: theme.id });
              }}
            />
          );
        })}
      </View>
    </Section>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
