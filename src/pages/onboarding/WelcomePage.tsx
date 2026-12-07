import { useNavigate } from 'react-router-dom';

import { Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { BrandMark } from '@/components/ui/BrandMark';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Stepper } from '@/components/ui/Stepper';
import { useAuth } from '@/features/auth/AuthProvider';
import { colors, radius, spacing } from '@/theme';

const STEPS = [
  { n: '01', title: 'Business profile', body: 'Name, WhatsApp number and logo — what your customers see.' },
  { n: '02', title: 'Measurement template', body: 'Start with Women, Men or Children, then rename anything.' },
  { n: '03', title: 'First customer', body: 'Add a customer and their measurements in under two minutes.' },
];

export function WelcomePage() {
  const navigate = useNavigate();
  const { session, signOut } = useAuth();

  const hasProfile = session?.hasProfile ?? false;
  const firstName = session?.fullName?.split(' ')[0] ?? 'there';

  return (
    <Screen contentStyle={{ paddingTop: spacing.xl, gap: spacing.lg }} ambience="hero">
      <Stepper step={1} />

      <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs, marginTop: spacing.sm }}>
        <BrandMark size={44} />
        <AppText variant="h1" style={{ marginTop: spacing.sm }}>
          Welcome, {firstName}
        </AppText>
        <AppText variant="bodyLg" color={colors.inkMuted}>
          Three short steps and your measurement book is ready. About two minutes.
        </AppText>
      </div>

      <Card style={{ gap: spacing.lg, backgroundColor: colors.surfaceMuted }}>
        {STEPS.map((step) => (
          <div key={step.n} style={{ display: 'flex', flexDirection: 'row', gap: spacing.md }}>
            <div
              style={{
                width: 28,
                height: 28,
                borderRadius: radius.xs,
                backgroundColor: colors.primarySoft,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginTop: 2,
                flexShrink: 0,
              }}
            >
              <AppText variant="caption" color={colors.primary}>
                {step.n}
              </AppText>
            </div>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: spacing.xxs }}>
              <AppText variant="label">{step.title}</AppText>
              <AppText variant="body" color={colors.inkMuted}>
                {step.body}
              </AppText>
            </div>
          </div>
        ))}
      </Card>

      <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm, marginTop: spacing.sm }}>
        {hasProfile ? (
          <Button label="Go to my dashboard" onPress={() => navigate('/home', { replace: true })} />
        ) : (
          <Button label="Set up my business" onPress={() => navigate('/onboarding/business')} />
        )}

        <Button
          label="Sign out"
          variant="ghost"
          onPress={async () => {
            await signOut();
            navigate('/', { replace: true });
          }}
        />
      </div>
    </Screen>
  );
}
