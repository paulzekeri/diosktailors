import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';

import { Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { SkeletonList } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { MessageCircleIcon } from '@/components/ui/icons';
import { repo } from '@/data';
import { businessKeys, systemKeys } from '@/data/queryKeys';
import { useBusiness, useReferrals } from '@/features/settings/queries';
import { copyText } from '@/lib/clipboard';
import { formatNaira, formatShortDate } from '@/lib/date';
import { goBack, openExternalUrl } from '@/lib/navigation';
import { colors, layout, radius, spacing } from '@/theme';

export function ReferralSettingsPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const client = useQueryClient();

  const business = useBusiness();
  const referrals = useReferrals();
  const systemConfig = useQuery({
    queryKey: systemKeys.config(),
    queryFn: () => repo.system.getConfig(),
  });

  const planPriceNgn = systemConfig.data?.basicPriceNgn ?? systemConfig.data?.subscriptionPriceNgn ?? 3000;
  const referralBonusPerSubscriber = systemConfig.data?.referralBonusCoins ?? 500;
  const coinRenewalThreshold = systemConfig.data?.coinRedemptionThreshold ?? 3000;

  const code = business.data?.referralCode ?? '—';
  const invite = `Hello! I run my tailoring work with DIOKS FashionSuite — measurements, jobs and delivery reminders in one place. Join with my code ${code}.`;
  const joined = referrals.data ?? [];
  const subscribedFriends = joined.filter((r) => r.status === 'subscribed').length;
  const doikPoints = business.data?.doikCoins ?? subscribedFriends * referralBonusPerSubscriber;
  const canRenewWithPoints = doikPoints >= coinRenewalThreshold;
  const pointsNeeded = Math.max(0, coinRenewalThreshold - doikPoints);
  const referralsNeeded =
    referralBonusPerSubscriber > 0 ? Math.ceil(pointsNeeded / referralBonusPerSubscriber) : 0;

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

  async function simulateTestBonus() {
    const updated = doikPoints + referralBonusPerSubscriber;
    try {
      await repo.business.save({ doikCoins: updated });
      await client.invalidateQueries({ queryKey: businessKeys.all });
      toast.show({
        message: `+${referralBonusPerSubscriber} DOIK POINT added (Test subscriber). Total: ${updated.toLocaleString()} DOIK POINT`,
        tone: 'success',
      });
    } catch {
      toast.show({ message: 'Could not update points', tone: 'danger' });
    }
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
          Earn {referralBonusPerSubscriber} DOIK POINT every time an invited tailor subscribes.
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

          <Card
            tone={canRenewWithPoints ? 'brand' : 'default'}
            style={{
              gap: spacing.sm,
              backgroundColor: canRenewWithPoints ? colors.primaryTint : undefined,
              borderColor: canRenewWithPoints ? colors.primarySoft : undefined,
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <AppText variant="micro" color={colors.inkSubtle}>
                DOIK POINT Balance
              </AppText>
              <AppText
                variant="caption"
                weight="semiBold"
                color={canRenewWithPoints ? colors.success : colors.primary}
              >
                {canRenewWithPoints
                  ? 'Free renewal unlocked'
                  : `${referralBonusPerSubscriber} DOIK POINT / subscriber`}
              </AppText>
            </div>

            <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'baseline', gap: spacing.xs }}>
              <AppText variant="display" weight="bold" tabular color={colors.primary}>
                {doikPoints.toLocaleString()}
              </AppText>
              <AppText variant="label" weight="semiBold" color={colors.inkMuted}>
                / {coinRenewalThreshold.toLocaleString()} DOIK POINT
              </AppText>
            </div>

            <div
              style={{
                width: '100%',
                height: 8,
                backgroundColor: colors.border,
                borderRadius: radius.full,
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: `${Math.min(100, Math.round((doikPoints / coinRenewalThreshold) * 100))}%`,
                  height: '100%',
                  backgroundColor: canRenewWithPoints ? colors.success : colors.primary,
                  borderRadius: radius.full,
                  transition: 'width 0.3s ease',
                }}
              />
            </div>

            <AppText variant="caption" color={colors.inkMuted}>
              {canRenewWithPoints
                ? `Your balance has reached ${coinRenewalThreshold.toLocaleString()} DOIK POINT! You can renew your annual studio plan for free in Subscription settings.`
                : `Earn ${coinRenewalThreshold.toLocaleString()} DOIK POINT (${referralsNeeded} more invited tailor ${referralsNeeded === 1 ? 'subscription' : 'subscriptions'}) for a free annual renewal.`}
            </AppText>

            <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs, paddingTop: spacing.xs }}>
              {canRenewWithPoints ? (
                <Button
                  label="Go to Subscription to Redeem (Free)"
                  onPress={() => navigate('/settings/subscription')}
                />
              ) : null}

              <button
                type="button"
                onClick={() => void simulateTestBonus()}
                style={{
                  minHeight: layout.touchTarget,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: 'none',
                  border: `1px dashed ${colors.border}`,
                  borderRadius: radius.md,
                  padding: `${spacing.xs}px ${spacing.sm}px`,
                  cursor: 'pointer',
                }}
              >
                <AppText variant="caption" weight="semiBold" color={colors.primary}>
                  + Simulate +{referralBonusPerSubscriber} DOIK POINT (Test referral subscription)
                </AppText>
              </button>
            </div>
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
                      {referral.inviteeLocation ? `${referral.inviteeLocation} · ` : ''}
                      Joined {formatShortDate(referral.joinedAt)}
                    </AppText>
                  </div>
                  <AppText
                    variant="caption"
                    weight="semiBold"
                    color={referral.status === 'subscribed' ? colors.success : colors.primary}
                  >
                    {referral.status === 'subscribed'
                      ? `Subscribed (+${referralBonusPerSubscriber} DOIK POINT)`
                      : 'On trial'}
                  </AppText>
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
              'They enter it while creating their account and start on the 14-day free trial.',
              `When they subscribe (from ${formatNaira(planPriceNgn)}/year), you earn ${referralBonusPerSubscriber} DOIK POINT.`,
              `Accumulate ${coinRenewalThreshold.toLocaleString()} DOIK POINT to renew your annual Basic plan 100% free!`,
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
