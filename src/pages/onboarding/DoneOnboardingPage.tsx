import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Stepper } from '@/components/ui/Stepper';
import { repo, repositoryErrorCopy, toRepositoryError } from '@/data';
import { useAuth } from '@/features/auth/AuthProvider';
import { useOnboarding } from '@/features/onboarding/OnboardingProvider';
import { formatPhoneDisplay, toE164 } from '@/lib/phone';
import { colors, radius, spacing } from '@/theme';

export function DoneOnboardingPage() {
  const navigate = useNavigate();
  const { refresh } = useAuth();
  const { draft, reset } = useOnboarding();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const whatsapp = toE164(draft.whatsappInput) ?? draft.whatsappInput;

  async function create() {
    setBusy(true);
    setError(null);
    try {
      await repo.business.create({
        businessName: draft.businessName || 'My Studio',
        whatsappNumber: whatsapp,
        phoneNumber: draft.phoneInput || undefined,
        email: draft.email || undefined,
        logoUrl: draft.logoUrl,
        address: draft.address || undefined,
        country: draft.country || undefined,
        state: draft.state || undefined,
        town: draft.town || undefined,
        socialMedia: {
          instagram: draft.instagram || undefined,
          facebook: draft.facebook || undefined,
          tiktok: draft.tiktok || undefined,
        },
        registrationInfo: draft.registrationInfo || undefined,
        preferredUnit: draft.unit,
        referrerCode: draft.referrerCode || undefined,
        discoverableInDirectory: draft.discoverableInDirectory,
      });
      await refresh();
      reset();
      navigate('/home', { replace: true });
    } catch (caught) {
      setError(repositoryErrorCopy[toRepositoryError(caught).code]);
    } finally {
      setBusy(false);
    }
  }

  if (!draft.businessName) {
    return (
      <Screen contentStyle={{ paddingTop: spacing.xl, gap: spacing.lg }}>
        <Card style={{ gap: spacing.sm, marginBottom: spacing.xxl }}>
          <AppText variant="h2">Almost there</AppText>
          <AppText variant="body" color={colors.inkMuted}>
            We still need your business name and WhatsApp number before we can open your book.
          </AppText>
        </Card>
        <Button label="Go back to business details" onPress={() => navigate('/onboarding/business', { replace: true })} />
      </Screen>
    );
  }

  const locationText = [draft.town, draft.state, draft.country].filter(Boolean).join(', ');
  const summaryRows = [
    { label: 'Business', value: draft.businessName },
    { label: 'WhatsApp', value: formatPhoneDisplay(whatsapp) || '—' },
    ...(locationText ? [{ label: 'Location', value: locationText }] : []),
    { label: 'Measurement unit', value: draft.unit === 'inches' ? 'Inches' : 'Centimetres' },
    ...(draft.referrerCode ? [{ label: 'Referral', value: draft.referrerCode }] : []),
  ];

  return (
    <Screen contentStyle={{ paddingTop: spacing.xl, gap: spacing.lg }}>
      <Stepper step={4} />

      <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
        <AppText variant="h1">Ready to open your book</AppText>
        <AppText variant="body" color={colors.inkMuted}>
          Check the details below. You can change all of this later in Settings.
        </AppText>
      </div>

      <Card style={{ gap: 0 }}>
        {summaryRows.map((row, index, rows) => (
          <div
            key={row.label}
            style={{
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: spacing.md,
              paddingTop: spacing.md,
              paddingBottom: spacing.md,
              borderBottom: index < rows.length - 1 ? `1px solid ${colors.border}` : 'none',
            }}
          >
            <AppText variant="caption" color={colors.inkMuted}>
              {row.label}
            </AppText>
            <AppText variant="label" style={{ flex: 1, textAlign: 'right' }}>
              {row.value}
            </AppText>
          </div>
        ))}
      </Card>

      <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
        {[
          'Your 14-day free trial starts now — no card needed.',
          'Customers never install anything; you message them on WhatsApp.',
          'Only you can see your customers and measurements.',
        ].map((line) => (
          <div key={line} style={{ display: 'flex', flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm }}>
            <span
              style={{
                width: 6,
                height: 6,
                borderRadius: radius.full,
                backgroundColor: colors.success,
                marginTop: 7,
                flexShrink: 0,
              }}
            />
            <AppText variant="caption" color={colors.inkMuted} style={{ flex: 1 }}>
              {line}
            </AppText>
          </div>
        ))}
      </div>

      {error ? (
        <div style={{ backgroundColor: colors.dangerSoft, borderRadius: radius.sm, padding: spacing.md }}>
          <AppText variant="caption" color={colors.danger} aria-live="polite">
            {error}
          </AppText>
        </div>
      ) : null}

      <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm, marginTop: spacing.sm }}>
        <Button label="Open my studio" onPress={() => void create()} loading={busy} />
        <Button label="Edit business details" variant="ghost" onPress={() => navigate('/onboarding/business')} />
      </div>
    </Screen>
  );
}
