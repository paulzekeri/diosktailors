import { useNavigate } from 'react-router-dom';

import { Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { SkeletonList } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { MessageCircleIcon } from '@/components/ui/icons';
import { useBusiness, useReferrals } from '@/features/settings/queries';
import { copyText } from '@/lib/clipboard';
import { formatShortDate } from '@/lib/date';
import { goBack, openExternalUrl } from '@/lib/navigation';
import { colors, layout, radius, spacing } from '@/theme';

export function ReferralSettingsPage() {
  const navigate = useNavigate();
  const toast = useToast();

  const business = useBusiness();
  const referrals = useReferrals();

  const code = business.data?.referralCode ?? '—';
  const invite = `Hello! I run my tailoring work with DIOKS FashionSuite — measurements, jobs and delivery reminders in one place. Join with my code ${code}.`;
  const joined = referrals.data ?? [];

  async function copyCode() {
    const copied = await copyText(code);
    toast.show(
      copied
        ? { message: 'Referral code copied', tone: 'success' }
        : { message: 'Select the code to copy it on this device', duration: 6000 },
    );
  }

  function shareInvite() {
    openExternalUrl(`https://wa.me/?text=${encodeURIComponent(invite)}`);
  }

  return (
    <Screen contentStyle={{ paddingTop: spacing.md, gap: spacing.lg }} bottomPadding={spacing.xxl}>
      <button
        type="button"
        aria-label="Back to settings"
        onClick={() => goBack(navigate, '/settings')}
        style={{
          minHeight: layout.touchTarget,
          display: 'inline-flex',
          alignItems: 'center',
          alignSelf: 'flex-start',
          background: 'none',
          border: 'none',
          padding: 0,
          cursor: 'pointer',
        }}
      >
        <AppText variant="label" weight="semiBold" color={colors.primary}>
          ← Settings
        </AppText>
      </button>

      <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xxs }}>
        <AppText variant="h1">Refer &amp; earn</AppText>
        <AppText variant="body" color={colors.inkMuted}>
          Share your code with another tailor. They start on the same free trial you did.
        </AppText>
      </div>

      {business.isLoading ? (
        <SkeletonList rows={2} />
      ) : (
        <>
          <Card tone="brand" style={{ gap: spacing.sm }} texture>
            <AppText variant="micro" color={colors.primary}>
              Your referral code
            </AppText>
            <AppText variant="display" weight="bold" style={{ letterSpacing: 1.5, userSelect: 'text' }}>
              {code}
            </AppText>
            <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm, paddingTop: spacing.xs }}>
              <Button
                label="Share on WhatsApp"
                variant="whatsapp"
                icon={<MessageCircleIcon size={18} color={colors.white} />}
                onPress={shareInvite}
              />
              <Button label="Copy code" variant="secondary" onPress={() => void copyCode()} />
            </div>
            <AppText variant="caption" color={colors.inkMuted}>
              The code is also on your business card in Settings.
            </AppText>
          </Card>

          <Card style={{ gap: spacing.xs }}>
            <AppText variant="micro" color={colors.inkSubtle}>
              Referral credit
            </AppText>
            <AppText variant="h2" tabular>₦0.00</AppText>
            <AppText variant="caption" color={colors.inkMuted}>
              Referral cash credits will unlock when reward payouts launch. Inviting other tailors with your code already works and tracks who joined below.
            </AppText>
          </Card>

          <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
            <AppText variant="h3">Friends who joined</AppText>
            {referrals.isLoading ? (
              <SkeletonList rows={2} />
            ) : referrals.isError ? (
              <EmptyState
                tone="error"
                title="Could not load your invites"
                actionLabel="Try again"
                onAction={() => void referrals.refetch()}
              />
            ) : joined.length === 0 ? (
              <EmptyState
                title="No one yet"
                description="When a tailor signs up with your code, they appear here."
                actionLabel="Share on WhatsApp"
                onAction={shareInvite}
              />
            ) : (
              joined.map((referral) => (
                <Card
                  key={referral.id}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 64 }}
                >
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: spacing.xxs }}>
                    <AppText variant="label">{referral.inviteeBusinessName}</AppText>
                    <AppText variant="caption" color={colors.inkMuted}>
                      Joined {formatShortDate(referral.joinedAt)}
                    </AppText>
                  </div>
                  <div
                    style={{
                      paddingLeft: spacing.sm,
                      paddingRight: spacing.sm,
                      paddingTop: spacing.xxs,
                      paddingBottom: spacing.xxs,
                      borderRadius: radius.full,
                      backgroundColor: colors.primaryTint,
                    }}
                  >
                    <AppText variant="caption" weight="semiBold" color={colors.primary}>
                      {referral.status === 'subscribed' ? 'Subscribed' : 'On trial'}
                    </AppText>
                  </div>
                </Card>
              ))
            )}
          </div>

          <Card style={{ gap: spacing.md }}>
            <AppText variant="micro" color={colors.inkSubtle}>
              How it works
            </AppText>
            {[
              'Share your code with a tailor you trust.',
              'They enter it while creating their account.',
              'Their studio appears in this list — no expiry, no chasing.',
            ].map((step, index) => (
              <div key={step} style={{ display: 'flex', flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' }}>
                <div
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: radius.full,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: colors.primarySoft,
                    flexShrink: 0,
                  }}
                >
                  <AppText variant="caption" weight="semiBold" color={colors.primary}>
                    {index + 1}
                  </AppText>
                </div>
                <AppText variant="body" color={colors.inkMuted} style={{ flex: 1 }}>
                  {step}
                </AppText>
              </div>
            ))}
          </Card>
        </>
      )}
    </Screen>
  );
}
