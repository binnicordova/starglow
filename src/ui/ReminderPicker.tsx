import { StyleSheet, View } from 'react-native';

import { formatTime, REMINDER_TIMES } from '../domain/onboarding';
import { sameReminder } from '../domain/reminders';
import type { Reminder } from '../store/useStarglow';
import { Chip } from './controls';
import { space } from './theme';

/** "None" plus the preset times, as one radio group. */
export function ReminderPicker({
  value,
  onChange,
}: {
  value: Reminder | null;
  onChange: (r: Reminder | null) => void;
}) {
  return (
    <View style={styles.chips} accessibilityRole="radiogroup">
      <Chip label="None" selected={value === null} onPress={() => onChange(null)} />
      {REMINDER_TIMES.map((time) => (
        <Chip
          key={`${time.hour}:${time.minute}`}
          label={formatTime(time.hour, time.minute)}
          icon="bell"
          selected={sameReminder(value, time)}
          onPress={() => onChange({ hour: time.hour, minute: time.minute })}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
