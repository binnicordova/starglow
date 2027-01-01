import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { SKY_THEMES } from '../domain/pass';
import { useStarglow } from '../store/useStarglow';
import { Chip, Section } from './controls';
import { useSkyTheme } from './useSkyTheme';
import { space } from './theme';

/** Sky themes. Pass themes show a lock and open the Pass screen until it's owned. */
export function ThemePicker() {
  const current = useSkyTheme();
  const passOwned = useStarglow((s) => s.passOwned);
  const setSkyTheme = useStarglow((s) => s.setSkyTheme);
  return (
    <Section title="Sky theme" hint={passOwned ? undefined : 'Dawn, Aurora and Ember come with the Starglow Pass.'}>
      <View style={styles.chips} accessibilityRole="radiogroup">
        {SKY_THEMES.map((theme) => {
          const locked = theme.pass && !passOwned;
          return (
            <Chip
              key={theme.id}
              label={theme.name}
              icon={locked ? 'lock' : undefined}
              selected={current.id === theme.id}
              onPress={() => (locked ? router.push('/pass') : setSkyTheme(theme.id))}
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
