import { Redirect, router } from 'expo-router';
import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { makeOwnRule, ruleCatalog, startDateOptions } from '../domain/onboarding';
import { customRuleLimit } from '../domain/pass';
import { MAX_RULE_LABEL, PRESETS, PresetId, presetRules, Rule } from '../domain/rules';
import { Reminder, useStarglow } from '../store/useStarglow';
import { ReminderPicker } from '../ui/ReminderPicker';
import { CheckRow, Chip, PrimaryButton, Section, TextLink } from '../ui/controls';
import { colors, radius, space, TOUCH, type } from '../ui/theme';
import { useToday } from '../ui/useToday';
import { track } from '../services/analytics';

/** One scrolling screen, every choice pre-filled, so a new user can start in a few seconds. */
export default function Onboarding() {
  const today = useToday();
  const startOptions = useMemo(() => startDateOptions(today), [today]);
  const catalog = useMemo(() => ruleCatalog(), []);

  const [presetId, setPresetId] = useState<PresetId>('soft');
  const [customRules, setCustomRules] = useState<Rule[]>(() => presetRules('soft'));
  const [ownLabel, setOwnLabel] = useState('');
  // Keep the chosen option, not a date, so "Today" stays today if the screen is open past midnight.
  const [startLabel, setStartLabel] = useState('Today');
  const startDate = (startOptions.find((o) => o.label === startLabel) ?? startOptions[0])?.key ?? today;
  const [reminder, setReminder] = useState<Reminder | null>(null);

  const startChallenge = useStarglow((s) => s.startChallenge);
  const saveReminder = useStarglow((s) => s.setReminder);
  const hasChallenge = useStarglow((s) => s.challenge !== null);
  const ruleLimit = customRuleLimit(useStarglow((s) => s.passOwned));

  const rules = presetId === 'custom' ? customRules : presetRules(presetId);
  const ownCount = customRules.filter((r) => r.id.startsWith('own-')).length;

  const toggleCustom = (rule: Rule) =>
    setCustomRules((current) =>
      current.some((r) => r.id === rule.id) ? current.filter((r) => r.id !== rule.id) : [...current, rule],
    );

  const addOwn = () => {
    const rule = makeOwnRule(ownLabel, customRules, ruleLimit);
    if (!rule) return;
    setCustomRules((current) => [...current, rule]);
    setOwnLabel('');
  };

  const begin = () => {
    startChallenge({ presetId, rules, startDate });
    saveReminder(reminder);
    track('onboarding_complete', {
      preset: presetId,
      rule_count: rules.length,
      start: startLabel,
      reminder: reminder !== null,
    });
    router.replace('/today');
  };

  // Never show the start form over a running challenge: its Start would wipe the saved days.
  if (hasChallenge) return <Redirect href="/today" />;

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={type.title} accessibilityRole="header">
            75 days. One star each.
          </Text>
          <Text style={[type.body, styles.lead]}>
            Finish a day and a star lights up. At Day 75 your stars become a constellation you name.
          </Text>

          <Section title="Pick your pace">
            <View style={styles.presets} accessibilityRole="radiogroup">
              {PRESETS.map((preset) => (
                <PresetCard
                  key={preset.id}
                  title={preset.title}
                  blurb={preset.blurb}
                  detail={`${preset.rules.length} daily habits`}
                  selected={presetId === preset.id}
                  onPress={() => setPresetId(preset.id)}
                />
              ))}
              <PresetCard
                title="Custom"
                blurb="Choose your own habits."
                detail={`${customRules.length} daily habits`}
                selected={presetId === 'custom'}
                onPress={() => setPresetId('custom')}
              />
            </View>
          </Section>

          {presetId === 'custom' ? (
            <Section title="Your habits" hint={`Add up to ${ruleLimit} of your own.`}>
              {catalog.map((rule) => (
                <CheckRow
                  key={rule.id}
                  label={ruleLabel(customRules.find((r) => r.id === rule.id) ?? rule)}
                  checked={customRules.some((r) => r.id === rule.id)}
                  onPress={() => toggleCustom(rule)}
                />
              ))}
              {customRules
                .filter((r) => r.id.startsWith('own-'))
                .map((rule) => (
                  <CheckRow key={rule.id} label={rule.label} checked onPress={() => toggleCustom(rule)} />
                ))}
              {ownCount < ruleLimit ? (
                <View style={styles.addRow}>
                  <TextInput
                    value={ownLabel}
                    onChangeText={setOwnLabel}
                    onSubmitEditing={addOwn}
                    placeholder="Add a habit, e.g. Stretch"
                    placeholderTextColor={colors.mist}
                    maxLength={MAX_RULE_LABEL}
                    returnKeyType="done"
                    style={styles.input}
                    accessibilityLabel="New habit"
                  />
                  <Chip label="Add" icon="plus" role="button" selected={false} onPress={addOwn} />
                </View>
              ) : null}
            </Section>
          ) : null}

          <Section title="Start">
            <View style={styles.chips} accessibilityRole="radiogroup">
              {startOptions.map((option) => (
                <Chip
                  key={option.key}
                  label={option.label}
                  selected={startDate === option.key}
                  onPress={() => setStartLabel(option.label)}
                />
              ))}
            </View>
          </Section>

          <Section title="Daily reminder" hint="Optional. You can change it later.">
            <ReminderPicker value={reminder} onChange={setReminder} />
          </Section>

          <TextLink
            label="Moving from another phone? Restore a backup"
            icon="upload"
            onPress={() => router.push('/data')}
          />
        </ScrollView>

        <View style={styles.footer}>
          <PrimaryButton
            label={startDate === today ? 'Start Day 1' : 'Start my 75 days'}
            disabled={rules.length === 0}
            onPress={begin}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function ruleLabel(rule: Rule) {
  if (rule.kind === 'water') return `Drink water (${rule.target} glasses)`;
  if (rule.kind === 'reading') return `Read (${rule.target} pages)`;
  return rule.label;
}

function PresetCard(props: { title: string; blurb: string; detail: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected: props.selected }}
      onPress={props.onPress}
      style={({ pressed }) => [styles.card, props.selected && styles.cardOn, pressed && { opacity: 0.8 }]}
    >
      <Text style={[type.heading, props.selected && styles.cardTitleOn]}>{props.title}</Text>
      <Text style={[type.small, props.selected && styles.cardTextOn]}>{props.blurb}</Text>
      <Text style={[type.small, styles.cardDetail, props.selected && styles.cardTextOn]}>{props.detail}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.night },
  flex: { flex: 1 },
  content: { padding: space.xl, paddingBottom: space.xxl },
  lead: { marginTop: space.md, color: colors.mist },
  presets: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  card: {
    flexBasis: '47%',
    flexGrow: 1,
    minHeight: 112,
    padding: space.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    gap: space.xs,
  },
  cardOn: { backgroundColor: colors.glow, borderColor: colors.glow },
  cardTitleOn: { color: colors.glowInk },
  cardTextOn: { color: colors.glowInk },
  cardDetail: { marginTop: 'auto' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  addRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  input: {
    flex: 1,
    minHeight: TOUCH,
    paddingHorizontal: space.lg,
    borderRadius: radius.sm,
    backgroundColor: colors.dusk,
    color: colors.starlight,
    fontSize: 16,
  },
  footer: { paddingHorizontal: space.xl, paddingVertical: space.md, borderTopWidth: 1, borderTopColor: colors.dusk },
});
