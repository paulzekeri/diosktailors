import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';

import { Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SkeletonList } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { CheckIcon, CloseIcon } from '@/components/ui/icons';
import { repo, repositoryErrorCopy, toRepositoryError, type PlanKey } from '@/data';
import { systemKeys } from '@/data/queryKeys';
import {
  PLAN_NAMES,
  PLAN_TAGLINES,
  planPriceNgn,
  referralBonusForPlan,
  resolvePlanKey,
} from '@/features/plans/entitlements';
import { useBusiness, useReferrals } from '@/features/settings/queries';
import { READ_ONLY_COPY } from '@/features/subscription/copy';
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

const REASSURANCE = [
  'Nothing is deleted when a subscription lapses.',
  'Every record stays readable, including photos and measurement history.',
  'Renewing restores editing immediately — no re-import, no re-entry.',
] as const;

const TIER_ORDER: PlanKey[] = ['basic', 'standard', 'premium', 'premium_pro'];

export function PaywallPage() {
  const navigate = useNavigate();
  const toast = useToast();

  const subscription = useSubscription();
  const business = useBusiness();
  const referrals = useReferrals();
  const renew = useRenewSubscription();
  const systemConfig = useQuery({
    queryKey: systemKeys.config(),
    queryFn: () => repo.system.getConfig(),
  });

  const sub = subscription.data;
  const [selectedPlan, setSelectedPlan] = useState<PlanKey>('basic');

  useEffect(() => {
    if (sub) setSelectedPlan(resolvePlanKey(sub));
  }, [sub]);

  const referralBonusPerSubscriber = referralBonusForPlan('basic', systemConfig.data);
  const planPrice = planPriceNgn(selectedPlan, systemConfig.data);
  const coinRenewalThreshold =
    selectedPlan === 'basic'
      ? systemConfig.data?.coinRedemptionThreshold ?? planPrice
      : planPrice;

  const phase = sub ? subscriptionPhase(sub) : null;
  const keyDate = sub ? subscriptionKeyDate(sub) : null;
  const days = sub ? subscriptionDaysLeft(sub) : 0;
  const writable = phase === 'trialing' || phase === 'active';

  const joined = referrals.data ?? [];
  const subscribedFriends = joined.filter((r) => r.status === 'subscribed').length;
  const doikPoints = business.data?.doikCoins ?? subscribedFriends * referralBonusPerSubscriber;
  const canRenewWithPoints = doikPoints >= coinRenewalThreshold;
  const pointsNeeded = Math.max(0, coinRenewalThreshold - doikPoints);
  const referralsNeeded =
    referralBonusPerSubscriber > 0 ? Math.ceil(pointsNeeded / referralBonusPerSubscriber) : 0;

  function renewWithCash() {
    renew.mutate(
      { useDoikCoins: false, planKey: selectedPlan },
      {
        onSuccess: () =>
          toast.show({
            message: `${PLAN_NAMES[selectedPlan]} Annual subscription renewed for 1 year`,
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
            message: `${PLAN_NAMES[selectedPlan]} Annual renewed with ${coinRenewalThreshold.toLocaleString()} DOIK POINT!`,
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
    <Screen ambience="hero" contentStyle={{ paddingTop: spacing.md, gap: spacing.lg }}>
      <button
        type="button"
        aria-label="Close"
        onClick={() => goBack(navigate, '/home')}
        style={{
          minHeight: layout.touchTarget,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          alignSelf: 'flex-start',
          background: 'none',
          border: 'none',
          padding: 0,
          cursor: 'pointer',
        }}
      >
        <CloseIcon size={16} color={colors.inkMuted} />
        <AppText variant="label" weight="semiBold" color={colors.inkMuted}>
          Close
        </AppText>
      </button>

      {subscription.isLoading || !sub ? (
        <SkeletonList rows={3} />
      ) : (
        <>
          <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
            <AppText variant="h1">{writable ? 'Your plan' : READ_ONLY_COPY.title}</AppText>
            <AppText variant="body" color={colors.inkMuted}>
              {writable ? 'Everything on your current plan is unlocked.' : READ_ONLY_COPY.banner}
            </AppText>
          </div>

          <Card tone={writable ? 'brand' : 'muted'} accent={writable ? undefined : 'danger'} texture>
            <AppText variant="micro" color={writable ? colors.primary : colors.danger}>
              {subscriptionStatusLabel(sub)}
            </AppText>
            <AppText variant="h2">{sub.planName || 'Basic Annual'}</AppText>
            <AppText variant="body" color={colors.inkMuted}>
              {phase === 'trialing'
                ? `${days === 1 ? '1 day' : `${days} days`} left on your free trial.`
                : phase === 'active'
                  ? keyDate
                    ? `Paid until ${formatLongDate(keyDate)}.`
                    : 'Active.'
                  : 'Read-only until you renew.'}
            </AppText>
          </Card>

          {writable ? (
            <Card style={{ gap: spacing.md }}>
              <AppText variant="h3">You&apos;re all set</AppText>
              <AppText variant="body" color={colors.inkMuted}>
                Creating, editing and deleting all work right now.
              </AppText>
              <Button label="Back to my records" onPress={() => goBack(navigate, '/home')} />
            </Card>
          ) : (
            <>
              <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
                {TIER_ORDER.map((tier) => {
                  const selected = selectedPlan === tier;
                  const price = planPriceNgn(tier, systemConfig.data);
                  return (
                    <button
                      key={tier}
                      type="button"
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
                        gap: 2,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <AppText variant="label" weight="semiBold">
                          {PLAN_NAMES[tier]} Annual
                        </AppText>
                        <AppText variant="label" weight="bold" tabular color={colors.primary}>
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

              <Card style={{ gap: spacing.md }}>
                <div
                  style={{
                    padding: spacing.sm + 2,
                    borderRadius: radius.md,
                    backgroundColor: canRenewWithPoints ? colors.primaryTint : colors.surfaceMuted,
                    border: `1px solid ${canRenewWithPoints ? colors.primarySoft : colors.border}`,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: spacing.xs,
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                    <AppText variant="caption" weight="semiBold" color={canRenewWithPoints ? colors.primaryDeep : colors.ink}>
                      DOIK POINT Balance
                    </AppText>
                    <AppText variant="caption" weight="bold" tabular color={colors.primary}>
                      {doikPoints.toLocaleString()} / {coinRenewalThreshold.toLocaleString()} DOIK POINT
                    </AppText>
                  </div>

                  <div
                    style={{
                      width: '100%',
                      height: 6,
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
                      }}
                    />
                  </div>

                  <AppText variant="caption" color={colors.inkMuted}>
                    {canRenewWithPoints
                      ? `You have ${coinRenewalThreshold.toLocaleString()} or more DOIK POINT! Redeem for a free 1-year ${PLAN_NAMES[selectedPlan]} renewal.`
                      : `Redeem once your DOIK POINT reaches ${coinRenewalThreshold.toLocaleString()} (${referralsNeeded} more ${referralsNeeded === 1 ? 'subscription' : 'subscriptions'}).`}
                  </AppText>
                </div>

                {canRenewWithPoints ? (
                  <>
                    <Button
                      label={`Renew with ${coinRenewalThreshold.toLocaleString()} DOIK POINT (100% Free)`}
                      variant="primary"
                      onPress={renewWithPoints}
                      loading={renew.isPending}
                    />
                    <Button
                      label={`Pay ${formatNaira(planPrice)} via Paystack instead`}
                      variant="secondary"
                      onPress={renewWithCash}
                      loading={renew.isPending}
                    />
                  </>
                ) : (
                  <Button
                    label={`Renew ${PLAN_NAMES[selectedPlan]} · ${formatNaira(planPrice)}/yr`}
                    onPress={renewWithCash}
                    loading={renew.isPending}
                  />
                )}
                <Button
                  label="View my records (read-only)"
                  variant="secondary"
                  onPress={() => navigate('/home', { replace: true })}
                />
              </Card>

              <Card tone="muted" style={{ gap: spacing.md }}>
                <AppText variant="micro" color={colors.inkSubtle}>
                  What read-only means
                </AppText>
                {REASSURANCE.map((line) => (
                  <div key={line} style={{ display: 'flex', flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' }}>
                    <span style={{ marginTop: 2, display: 'flex', flexShrink: 0 }}>
                      <CheckIcon size={16} color={colors.success} />
                    </span>
                    <AppText variant="body" color={colors.inkMuted} style={{ flex: 1 }}>
                      {line}
                    </AppText>
                  </div>
                ))}
              </Card>
            </>
          )}
        </>
      )}
    </Screen>
  );
}
