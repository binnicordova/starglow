import Feather from '@expo/vector-icons/Feather';
import { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, space, TOUCH, type } from './theme';

export function PrimaryButton({
  label,
  onPress,
  disabled,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.primary, disabled && styles.disabled, pressed && styles.pressed]}
    >
      <Text style={styles.primaryLabel}>{label}</Text>
    </Pressable>
  );
}

export function Chip({
  label,
  selected,
  onPress,
  icon,
  role = 'radio',
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  icon?: keyof typeof Feather.glyphMap;
  /** `radio` for one-of-many choices, `switch` for independent toggles, `button` for actions. */
  role?: 'radio' | 'switch' | 'button';
}) {
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityState={role === 'radio' ? { selected } : role === 'switch' ? { checked: selected } : undefined}
      onPress={onPress}
      style={({ pressed }) => [styles.chip, selected && styles.chipOn, pressed && styles.pressed]}
    >
      {icon ? <Feather name={icon} size={16} color={selected ? colors.glowInk : colors.mist} /> : null}
      <Text style={[styles.chipLabel, selected && styles.chipLabelOn]}>{label}</Text>
    </Pressable>
  );
}

export function CheckRow({ label, checked, onPress }: { label: string; checked: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={[styles.box, checked && styles.boxOn]}>
        {checked ? <Feather name="check" size={18} color={colors.glowInk} /> : null}
      </View>
      <Text style={[type.body, styles.rowLabel, checked && styles.rowLabelDone]}>{label}</Text>
    </Pressable>
  );
}

export function Counter({
  label,
  unit,
  value,
  target,
  onChange,
}: {
  label: string;
  unit: string;
  value: number;
  target: number;
  onChange: (value: number) => void;
}) {
  const done = value >= target;
  return (
    <View style={styles.row}>
      <View style={[styles.box, done && styles.boxOn]}>
        {done ? <Feather name="check" size={18} color={colors.glowInk} /> : null}
      </View>
      <View style={styles.rowLabel}>
        <Text style={type.body}>{label}</Text>
        <Text style={type.small} accessibilityLabel={`${value} of ${target} ${unit}`}>
          <Text style={styles.count}>{value}</Text> / {target} {unit}
        </Text>
      </View>
      <RoundButton icon="minus" label={`One less ${unit}`} disabled={value <= 0} onPress={() => onChange(value - 1)} />
      <RoundButton icon="plus" label={`One more ${unit}`} onPress={() => onChange(value + 1)} />
    </View>
  );
}

function RoundButton({
  icon,
  label,
  onPress,
  disabled,
}: {
  icon: 'plus' | 'minus';
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => [styles.round, disabled && styles.disabled, pressed && styles.pressed]}
    >
      <Feather name={icon} size={20} color={colors.starlight} />
    </Pressable>
  );
}

export function Section({ title, children, hint }: { title: string; children: ReactNode; hint?: string }) {
  return (
    <View style={styles.section}>
      <Text style={type.heading} accessibilityRole="header">
        {title}
      </Text>
      {hint ? <Text style={type.small}>{hint}</Text> : null}
      <View style={styles.sectionBody}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  primary: {
    minHeight: 56,
    borderRadius: radius.pill,
    backgroundColor: colors.glow,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.xl,
  },
  primaryLabel: { fontSize: 17, fontWeight: '700', color: colors.glowInk },
  disabled: { opacity: 0.4 },
  pressed: { opacity: 0.75 },
  chip: {
    minHeight: TOUCH,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingHorizontal: space.lg,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
  },
  chipOn: { backgroundColor: colors.glow, borderColor: colors.glow },
  chipLabel: { fontSize: 15, color: colors.starlight },
  chipLabelOn: { color: colors.glowInk, fontWeight: '600' },
  row: { minHeight: TOUCH + 8, flexDirection: 'row', alignItems: 'center', gap: space.md },
  rowLabel: { flex: 1 },
  rowLabelDone: { color: colors.mist },
  box: {
    width: 28,
    height: 28,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: colors.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxOn: { backgroundColor: colors.glow, borderColor: colors.glow },
  count: { color: colors.starlight, fontWeight: '700', fontVariant: ['tabular-nums'] },
  round: {
    width: TOUCH,
    height: TOUCH,
    borderRadius: radius.pill,
    backgroundColor: colors.dusk,
    alignItems: 'center',
    justifyContent: 'center',
  },
  section: { gap: space.xs, marginTop: space.xxl },
  sectionBody: { marginTop: space.md, gap: space.sm },
});

/** A quiet secondary action: full 48dp row, underlined so it reads as tappable. */
export function TextLink({
  label,
  icon,
  onPress,
}: {
  label: string;
  icon: keyof typeof Feather.glyphMap;
  onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="link" onPress={onPress} style={linkStyles.row} hitSlop={4}>
      <Feather name={icon} size={18} color={colors.mist} />
      <Text style={[type.body, linkStyles.label]}>{label}</Text>
    </Pressable>
  );
}

const linkStyles = StyleSheet.create({
  row: { minHeight: TOUCH, flexDirection: 'row', alignItems: 'center', gap: space.sm },
  label: { color: colors.mist, textDecorationLine: 'underline' },
});
