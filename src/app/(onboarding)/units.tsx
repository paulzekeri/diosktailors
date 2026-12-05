import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Stepper } from '@/components/ui/Stepper';
import type { Unit } from '@/data';
import { useOnboarding } from '@/features/onboarding/OnboardingProvider';
import { colors, radius, spacing } from '@/theme';

const UNITS: Array<{ key: Unit; label: string; hint: string }> = [
  { key: 'inches', label: 'Inches', hint: 'Most common in Nigeria' },
  { key: 'cm', label: 'Centimetres', hint: 'Switchable per measurement' },
];

/**
 * Onboarding step 3 (R2.2c) — **units only**. The starter-template picker is gone:
 * garments come from the platform catalogue, so there is nothing for a new tailor to
 * choose before their first customer.
 */
export default function UnitsScreen() {
  const router = useRouter();
  const { draft, update } = useOnboarding();
  const [unit, setUnit] = useState<Unit>(draft.unit);

  return (
    <Screen contentStyle={styles.content}>
      <Stepper step={3} />

      <View style={styles.headline}>
        <AppText variant="h1">How do you measure?</AppText>
        <AppText variant="body" color={colors.inkMuted}>
          Pick your default unit. Every garment you sew is already in the catalogue, and you can
          rename or add fields whenever you like.
        </AppText>
      </View>

      <View style={styles.section}>
        <AppText variant="label">Default unit</AppText>
        <View style={styles.segment}>
          {UNITS.map((option) => {
            const active = unit === option.key;
            return (
              <Pressable
                key={option.key}
                accessibilityRole="radio"
                accessibilityState={{ checked: active }}
                onPress={() => setUnit(option.key)}
                style={[styles.segmentItem, active && styles.segmentItemActive]}
              >
                <AppText variant="label" color={active ? colors.primary : colors.ink}>
                  {option.label}
                </AppText>
                <AppText variant="caption" color={colors.inkMuted} center>
                  {option.hint}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </View>

      <Button
        label="Continue"
        onPress={() => {
          update({ unit });
          router.push('/referral');
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.lg },
  headline: { gap: spacing.xs },
  section: { gap: spacing.sm },
  segment: { flexDirection: 'row', gap: spacing.sm },
  segmentItem: {
    flex: 1,
    gap: 2,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  segmentItemActive: { borderColor: colors.primary, backgroundColor: colors.primaryTint },
});
