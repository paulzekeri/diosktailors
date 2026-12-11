import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';

import { Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { SkeletonList } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { UpgradePromptCard } from '@/components/ui/UpgradePromptCard';
import { CheckIcon } from '@/components/ui/icons';
import { repo, repositoryErrorCopy, toRepositoryError, type PlanKey } from '@/data';
import { systemKeys } from '@/data/queryKeys';
import { useAuth } from '@/features/auth/AuthProvider';
import {
  PLAN_NAMES,
  PLAN_TAGLINES,
  planPriceNgn,
  resolvePlanKey,
  staffRoleCanAccessSettingsArea,
} from '@/features/plans/entitlements';
import { useBusiness, useReferrals } from '@/features/settings/queries';
import { useRenewSubscription, useSubscription } from '@/features/subscription/queries';
import { formatLongDate, formatNaira } from '@/lib/date';
import { goBack } from '@/lib/navigation';
import {
  subscriptionDaysLeft,
  subscriptionKeyDate,
  subscriptionPhase,
  subscriptionStatusLabel,
} from '@/lib/subscription';
import { colors, layout, radius, spacing } from '@/theme';

const TIER_BULLETS: Record<PlanKey, ReadonlyArray<string>> = {
  basic: [
    'Unlimited customers & full Measurement Book + diagrams',
    'Job quantity pricing, payments, expenses & per-job net profit',
    'Share measurement brief to external tailors on WhatsApp',
    'Tailor Community groups & cooperative alerts',
  ],
  standard: [
    'Everything in Basic',
    'Studio-wide monthly Income Tracker & cashbook',
    'All-customers Debtors list & 1-tap balance reminders',
    'PDF & CSV monthly financial statements',
  ],
  premium: [
    'Everything in Standard',
    'Up to 5 team accounts (Owner, Secretary & Tailor roles)',
    'In-app job assignment & Tailor "Assigned to me" queue',
    'Priority multi-user & upcoming Style Catalog access',
  ],
};

const TIER_ORDER: PlanKey[] = ['basic', 'standard', 'premium'];

export function SubscriptionPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { session } = useAuth();

  const subscription = useSubscription();
  const business = useBusiness();
  const referrals = useReferrals();
  const renew = useRenewSubscription();
  const systemConfig = useQuery({
    queryKey: systemKeys.config(),
    queryFn: () => repo.system.getConfig(),
  });

  const sub = subscription.data;
  const activePlanKey = resolvePlanKey(sub);
  const [selectedPlan, setSelectedPlan] = useState<PlanKey>(activePlanKey);

  useEffect(() => {
    if (sub) setSelectedPlan(resolvePlanKey(sub));
  }, [sub]);

  if (!staffRoleCanAccessSettingsArea('subscription', session?.staffRole)) {
    return (
      <UpgradePromptCard
        roleRestricted
        title="Owner access required"
        description="Only the studio owner can manage annual plans, billing, or DOIK POINT redemptions."
        backTo="/settings"
        backLabel="← Settings"
      />
    );
  }

  const subscriptionDays = systemConfig.data?.subscriptionDays ?? 365;
  const referralBonusPerSubscriber = systemConfig.data?.referralBonusCoins ?? 500;
  const selectedPriceNgn = planPriceNgn(selectedPlan, systemConfig.data);
  const coinRenewalThreshold =
    selectedPlan === 'basic'
      ? systemConfig.data?.coinRedemptionThreshold ?? selectedPriceNgn
      : selectedPriceNgn;
  const monthlyEquivalent = Math.round(selectedPriceNgn / 12);

  const phase = sub ? subscriptionPhase(sub) : null;
  const days = sub ? subscriptionDaysLeft(sub) : 0;
  const keyDate = sub ? subscriptionKeyDate(sub) : null;
  const readOnly = phase === 'expired' || phase === 'cancelled';

  const joined = referrals.data ?? [];
  const subscribedFriends = joined.filter((r) => r.status === 'subscribed').length;
  const doikPoints = business.data?.doikCoins ?? subscribedFriends * referralBonusPerSubscriber;
  const canRenewWithPoints = doikPoints >= coinRenewalThreshold;
  const pointsNeeded = Math.max(0, coinRenewalThreshold - doikPoints);
  const referralsNeeded =
    referralBonusPerSubscriber > 0 ? Math.ceil(pointsNeeded / referralBonusPerSubscriber) : 0;

  const detail = !sub
    ? ''
    : phase === 'trialing'
      ? `Free trial open for ${days === 1 ? '1 more day' : `${days} more days`}.`
      : phase === 'active'
        ? keyDate
          ? `Active until ${formatLongDate(keyDate)}.`
          : 'Active.'
        : phase === 'cancelled'
          ? 'Cancelled. Records stay readable; changes are paused.'
          : 'Read-only. Records stay readable; changes are paused.';

  function renewWithCash() {
    renew.mutate(
      { useDoikCoins: false, planKey: selectedPlan },
      {
        onSuccess: () =>
          toast.show({
            message: `${PLAN_NAMES[selectedPlan]} Annual plan activated for ${subscriptionDays} days`,
            tone: 'success',
          }),
        onError: (error) =>
          toast.show({
            message:
              repositoryErrorCopy[toRepositoryError(error).code] ??
              (error instanceof Error ? error.message : 'Renewal failed'),
            tone: 'danger',
            duration: 6000,
          }),
      },
    );
  }

  function renewWithPoints() {
    renew.mutate(
      { useDoikCoins: true, planKey: selectedPlan },
      {
        onSuccess: () =>
          toast.show({
            message: `${PLAN_NAMES[selectedPlan]} Annual activated with ${coinRenewalThreshold.toLocaleString()} DOIK POINT!`,
            tone: 'success',
          }),
        onError: (error) =>
          toast.show({
            message:
              error instanceof Error
                ? error.message
                : repositoryErrorCopy[toRepositoryError(error).code],
            tone: 'danger',
            duration: 6000,
          }),
      },
    );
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
        <AppText variant="h1">Annual plans &amp; billing</AppText>
        <AppText variant="body" color={colors.inkMuted}>
          Simple yearly pricing. Community access and per-job profit tracking are included on every plan.
        </AppText>
      </div>

      {subscription.isLoading ? (
        <SkeletonList rows={2} />
      ) : subscription.isError || !sub ? (
        <EmptyState
          tone="error"
          title="Could not load your subscription"
          description={repositoryErrorCopy[toRepositoryError(subscription.error).code]}
          actionLabel="Try again"
          onAction={() => void subscription.refetch()}
        />
      ) : (
        <>
          <Card
            tone={readOnly ? 'muted' : 'brand'}
            accent={readOnly ? 'danger' : undefined}
            style={{ gap: spacing.xs }}
            texture
          >
            <AppText variant="micro" color={readOnly ? colors.danger : colors.primary}>
              {subscriptionStatusLabel(sub)} · {PLAN_NAMES[activePlanKey].toUpperCase()}
            </AppText>
            <AppText variant="h2">{sub.planName || `${PLAN_NAMES[activePlanKey]} Annual`}</AppText>
            <AppText variant="body" color={colors.inkMuted}>
              {detail}
            </AppText>
          </Card>

          {/* 3-Tier Annual Selector */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
            <AppText variant="h3">Choose your annual plan</AppText>
            {TIER_ORDER.map((tier) => {
              const selected = selectedPlan === tier;
              const price = planPriceNgn(tier, systemConfig.data);
              return (
                <button
                  key={tier}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setSelectedPlan(tier)}
                  style={{
                    padding: spacing.md,
                    borderRadius: radius.md,
                    border: `${selected ? 2 : 1}px solid ${selected ? colors.primary : colors.border}`,
                    backgroundColor: selected ? colors.primaryTint : colors.surface,
                    textAlign: 'left',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: spacing.xs,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: spacing.sm }}>
                    <AppText variant="h3" color={selected ? colors.primaryDeep : colors.ink}>
                      {PLAN_NAMES[tier]}
                    </AppText>
                    <AppText variant="h3" weight="bold" tabular color={colors.primary}>
                      {formatNaira(price)}/yr
                    </AppText>
                  </div>
                  <AppText variant="caption" color={colors.inkMuted}>
                    {PLAN_TAGLINES[tier]}
                  </AppText>
                </button>
              );
            })}
          </div>

          {/* Selected Tier Details */}
          <Card style={{ gap: spacing.md }}>
            <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm }}>
              <AppText variant="display" weight="bold" tabular>
                {formatNaira(selectedPriceNgn)}
              </AppText>
              <AppText variant="caption" color={colors.inkMuted}>
                per year ({formatNaira(monthlyEquivalent)}/month equivalent)
              </AppText>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
              {TIER_BULLETS[selectedPlan].map((item) => (
                <div key={item} style={{ display: 'flex', flexDirection: 'row', gap: spacing.sm, alignItems: 'center' }}>
                  <CheckIcon size={16} color={colors.success} />
                  <AppText variant="body" color={colors.inkMuted} style={{ flex: 1 }}>
                    {item}
                  </AppText>
                </div>
              ))}
            </div>
          </Card>

          {/* DOIK POINT Balance & Redemption Card */}
          <Card
            tone={canRenewWithPoints ? 'brand' : 'default'}
            style={{
              gap: spacing.sm,
              backgroundColor: canRenewWithPoints ? colors.primaryTint : colors.surfaceMuted,
              borderColor: canRenewWithPoints ? colors.primarySoft : colors.border,
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <AppText variant="micro" color={colors.inkSubtle}>
                  INTERNAL REFERRAL CREDIT
                </AppText>
                <AppText variant="h3" color={canRenewWithPoints ? colors.primaryDeep : colors.ink}>
                  DOIK POINT Balance
                </AppText>
              </div>
              <AppText
                variant="caption"
                weight="bold"
                tabular
                color={canRenewWithPoints ? colors.success : colors.inkMuted}
              >
                {canRenewWithPoints ? 'Free renewal unlocked' : `${pointsNeeded.toLocaleString()} more needed`}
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
                ? `Your balance has reached ${coinRenewalThreshold.toLocaleString()} DOIK POINT! Redeem it now to activate ${PLAN_NAMES[selectedPlan]} Annual 100% free.`
                : `Earn ${referralBonusPerSubscriber} DOIK POINT per subscribed tailor referral. Reach ${coinRenewalThreshold.toLocaleString()} DOIK POINT (${referralsNeeded} more ${referralsNeeded === 1 ? 'subscription' : 'subscriptions'}) for a free ${PLAN_NAMES[selectedPlan]} renewal.`}
            </AppText>

            {canRenewWithPoints ? (
              <Button
                label={`Activate ${PLAN_NAMES[selectedPlan]} with ${coinRenewalThreshold.toLocaleString()} DOIK POINT (Free)`}
                variant="primary"
                onPress={renewWithPoints}
                loading={renew.isPending}
              />
            ) : null}
          </Card>

          <Button
            label={
              readOnly
                ? `Activate ${PLAN_NAMES[selectedPlan]} Annual (${formatNaira(selectedPriceNgn)})`
                : `${activePlanKey === selectedPlan ? 'Extend' : 'Switch to'} ${PLAN_NAMES[selectedPlan]} Annual (${formatNaira(selectedPriceNgn)}/yr)`
            }
            variant={canRenewWithPoints ? 'secondary' : 'primary'}
            onPress={renewWithCash}
            loading={renew.isPending}
          />

          <button
            type="button"
            aria-label="Open the referral screen"
            onClick={() => navigate('/settings/referral')}
            style={{
              minHeight: layout.touchTarget,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
            }}
          >
            <AppText variant="caption" weight="semiBold" color={colors.primary}>
              Invite tailors to earn DOIK POINT
            </AppText>
          </button>
        </>
      )}
    </Screen>
  );
}
