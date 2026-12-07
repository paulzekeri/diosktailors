import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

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

export function UnitsOnboardingPage() {
  const navigate = useNavigate();
  const { draft, update } = useOnboarding();
  const [unit, setUnit] = useState<Unit>(draft.unit);

  return (
    <Screen contentStyle={{ paddingTop: spacing.xl, gap: spacing.lg }}>
      <Stepper step={3} />

      <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
        <AppText variant="h1">How do you measure?</AppText>
        <AppText variant="body" color={colors.inkMuted}>
          Pick your default unit. Every garment you sew is already in the catalogue, and you can
          rename or add fields whenever you like.
        </AppText>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
        <AppText variant="label">Default unit</AppText>
        <div style={{ display: 'flex', flexDirection: 'row', gap: spacing.sm }}>
          {UNITS.map((option) => {
            const active = unit === option.key;
            return (
              <button
                key={option.key}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setUnit(option.key)}
                style={{
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 2,
                  paddingTop: spacing.md,
                  paddingBottom: spacing.md,
                  paddingLeft: spacing.sm,
                  paddingRight: spacing.sm,
                  alignItems: 'center',
                  border: `1px solid ${active ? colors.primary : colors.borderStrong}`,
                  borderRadius: radius.md,
                  backgroundColor: active ? colors.primaryTint : colors.surface,
                  cursor: 'pointer',
                }}
              >
                <AppText variant="label" color={active ? colors.primary : colors.ink}>
                  {option.label}
                </AppText>
                <AppText variant="caption" color={colors.inkMuted} center>
                  {option.hint}
                </AppText>
              </button>
            );
          })}
        </div>
      </div>

      <Button
        label="Continue"
        onPress={() => {
          update({ unit });
          navigate('/onboarding/referral');
        }}
      />
    </Screen>
  );
}
