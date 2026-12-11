import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Stepper } from '@/components/ui/Stepper';
import { TextField } from '@/components/ui/TextField';
import { useOnboarding } from '@/features/onboarding/OnboardingProvider';
import { colors, radius, spacing } from '@/theme';

const CODE_PATTERN = /^DIOKS-[A-Z0-9]{4,10}$/i;

export function ReferralOnboardingPage() {
  const navigate = useNavigate();
  const { draft, update } = useOnboarding();
  const [code, setCode] = useState(draft.referrerCode || 'DIOKS-ADMIN');
  const [error, setError] = useState<string | undefined>();

  function next(skip = false) {
    if (skip) {
      update({ referrerCode: 'DIOKS-ADMIN' });
      navigate('/onboarding/done');
      return;
    }

    const trimmed = code.trim().toUpperCase() || 'DIOKS-ADMIN';
    if (!CODE_PATTERN.test(trimmed)) {
      setError('Codes look like DIOKS-AB12 or DIOKS-ADMIN');
      return;
    }

    update({ referrerCode: trimmed });
    navigate('/onboarding/done');
  }

  return (
    <Screen contentStyle={{ paddingTop: spacing.xl, gap: spacing.lg }}>
      <Stepper step={4} />

      <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm, marginTop: spacing.sm }}>
        <AppText variant="h1">Were you invited?</AppText>
        <AppText variant="body" color={colors.inkMuted}>
          If another tailor shared their code, enter it here. Everyone must be referred — if left blank, it defaults to DIOKS-ADMIN (system dev account).
        </AppText>
      </div>

      <TextField
        label="Referral code (Mandatory)"
        value={code}
        onChangeText={(text) => {
          setCode(text.toUpperCase());
          if (error) setError(undefined);
        }}
        placeholder="DIOKS-ADMIN"
        autoCapitalize="characters"
        error={error}
        helper="Defaults to DIOKS-ADMIN (system dev account) if left blank."
      />

      <Card style={{ backgroundColor: colors.surfaceMuted, gap: spacing.xxs, borderRadius: radius.md }}>
        <AppText variant="label">How invites work</AppText>
        <AppText variant="caption" color={colors.inkMuted}>
          When you subscribe to an annual plan (from ₦3,000/year), the tailor or marketer who invited you receives
          500 to 2,500 DOIK POINT depending on your plan (Basic 500 · Standard 1,000 · Premium 2,000 · Premium Pro
          2,500). You will also get your own invite code to earn DOIK POINT per paying tailor.
        </AppText>
      </Card>

      <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.md, marginTop: spacing.sm }}>
        <Button label="Continue" onPress={() => next(false)} />
        <button
          type="button"
          onClick={() => next(true)}
          style={{ background: 'none', border: 'none', cursor: 'pointer', alignSelf: 'center', padding: spacing.xs }}
        >
          <AppText variant="label" color={colors.inkMuted} center>
            Skip for now
          </AppText>
        </button>
      </div>
    </Screen>
  );
}
