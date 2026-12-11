import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';

import { Screen } from '@/components/layout/Screen';
import { TopUpPointsModal } from '@/components/subscription/TopUpPointsModal';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { SkeletonList } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { UpgradePromptCard } from '@/components/ui/UpgradePromptCard';
import { CheckIcon, ChevronRightIcon, PlusIcon, WalletIcon } from '@/components/ui/icons';
import { repo, repositoryErrorCopy, toRepositoryError, type PlanKey } from '@/data';
import { systemKeys } from '@/data/queryKeys';
import { useAuth } from '@/features/auth/AuthProvider';
import {
  CONFIGURABLE_FEATURES,
  PLAN_NAMES,
  PLAN_TAGLINES,
  maxStaffSeatsForPlan,
  planPriceNgn,
  referralBonusForPlan,
  resolvePlanFeatures,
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
    'Payment receipts for full & advance payments pushed to customer WhatsApp',
    'Up to 3 team users (Secretary, Operations Manager / Supervisor, Tailor)',
    'In-app job assignment & Tailor "Assigned to me" queue',
    'Priority multi-user & upcoming Style Catalog access',
  ],
  premium_pro: [
    'Everything in Premium',
    'Up to 9 team users (Owners, Supervisors, Secretaries & Tailors)',
    'Built for high-volume workshops & multi-branch teams',
    'Priority multi-user & Style Catalog access',
  ],
};

const TIER_ORDER: PlanKey[] = ['basic', 'standard', 'premium', 'premium_pro'];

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
  const [showTopUpModal, setShowTopUpModal] = useState(false);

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
  const basicBonus = referralBonusForPlan('basic', systemConfig.data);
  const standardBonus = referralBonusForPlan('standard', systemConfig.data);
  const premiumBonus = referralBonusForPlan('premium', systemConfig.data);
  const premiumProBonus = referralBonusForPlan('premium_pro', systemConfig.data);
  const selectedPriceNgn = planPriceNgn(selectedPlan, systemConfig.data);
  const coinRenewalThreshold =
    selectedPlan === 'basic'
      ? systemConfig.data?.coinRedemptionThreshold ?? selectedPriceNgn
      : selectedPriceNgn;

  const phase = sub ? subscriptionPhase(sub) : null;
  const days = sub ? subscriptionDaysLeft(sub) : 0;
  const keyDate = sub ? subscriptionKeyDate(sub) : null;
  const readOnly = phase === 'expired' || phase === 'cancelled';

  const joined = referrals.data ?? [];
  const subscribedFriends = joined.filter((r) => r.status === 'subscribed').length;
  const doikPoints = business.data?.doikCoins ?? subscribedFriends * basicBonus;
  const pointsNeeded = Math.max(0, coinRenewalThreshold - doikPoints);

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

  function renewWithCash(tier: PlanKey = selectedPlan) {
    renew.mutate(
      { useDoikCoins: false, planKey: tier },
      {
        onSuccess: () =>
          toast.show({
            message: `${PLAN_NAMES[tier]} Annual plan activated for ${subscriptionDays} days`,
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

  function renewWithPoints(tier: PlanKey = selectedPlan, thresholdForTier: number = coinRenewalThreshold) {
    renew.mutate(
      { useDoikCoins: true, planKey: tier },
      {
        onSuccess: () =>
          toast.show({
            message: `${PLAN_NAMES[tier]} Annual activated with ${thresholdForTier.toLocaleString()} DOIK POINT!`,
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

          {/* 3-Tier Annual Accordion Selector (Details appear directly under chosen plan) */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: spacing.xs }}>
              <AppText variant="h3">Choose your annual plan</AppText>
              <AppText variant="caption" color={colors.inkMuted}>
                Tap a plan to view &amp; subscribe
              </AppText>
            </div>

            {TIER_ORDER.map((tier) => {
              const selected = selectedPlan === tier;
              const price = planPriceNgn(tier, systemConfig.data);
              const monthly = Math.round(price / 12);
              const tierCoinThreshold =
                tier === 'basic'
                  ? systemConfig.data?.coinRedemptionThreshold ?? price
                  : price;
              const canUsePointsForTier = doikPoints >= tierCoinThreshold;
              const tierPointsNeeded = Math.max(0, tierCoinThreshold - doikPoints);
              const customPlanList = systemConfig.data?.planFeatures?.[tier];
              const tierBullets = customPlanList
                ? (() => {
                    const enabledSet = new Set(resolvePlanFeatures(tier, systemConfig.data));
                    const items = CONFIGURABLE_FEATURES.filter((f) => enabledSet.has(f.key)).map((f) =>
                      f.key === 'staff_accounts'
                        ? `${f.label} (up to ${maxStaffSeatsForPlan(tier, systemConfig.data)} users)`
                        : f.label,
                    );
                    return items.length > 0 ? items : ['Core studio access'];
                  })()
                : TIER_BULLETS[tier];

              return (
                <div
                  key={tier}
                  style={{
                    borderRadius: radius.md,
                    border: `${selected ? 2 : 1}px solid ${selected ? colors.primary : colors.border}`,
                    backgroundColor: selected ? colors.surface : colors.surface,
                    overflow: 'hidden',
                    boxShadow: selected ? '0 8px 20px -6px rgba(0,0,0,0.08)' : 'none',
                  }}
                >
                  {/* Plan Header Button */}
                  <button
                    type="button"
                    aria-expanded={selected}
                    aria-pressed={selected}
                    onClick={(e) => {
                      setSelectedPlan(tier);
                      const wrapper = e.currentTarget.parentElement;
                      if (wrapper) {
                        requestAnimationFrame(() =>
                          wrapper.scrollIntoView({ behavior: 'smooth', block: 'nearest' }),
                        );
                      }
                    }}
                    style={{
                      width: '100%',
                      padding: spacing.md,
                      backgroundColor: selected ? colors.primaryTint : colors.surface,
                      border: 'none',
                      textAlign: 'left',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: spacing.xs,
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: spacing.sm,
                        width: '100%',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: spacing.xs }}>
                        <span
                          style={{
                            display: 'inline-flex',
                            transform: selected ? 'rotate(90deg)' : 'rotate(0deg)',
                            transition: 'transform 0.2s ease',
                          }}
                        >
                          <ChevronRightIcon size={16} color={selected ? colors.primaryDeep : colors.inkMuted} />
                        </span>
                        <AppText variant="h3" color={selected ? colors.primaryDeep : colors.ink}>
                          {PLAN_NAMES[tier]}
                        </AppText>
                        {tier === activePlanKey ? (
                          <span
                            style={{
                              fontSize: 10,
                              fontWeight: 700,
                              textTransform: 'uppercase',
                              padding: '2px 6px',
                              borderRadius: radius.xs,
                              backgroundColor: colors.primarySoft,
                              color: colors.primaryDeep,
                            }}
                          >
                            Current
                          </span>
                        ) : null}
                      </div>
                      <AppText variant="h3" weight="bold" tabular color={colors.primary}>
                        {formatNaira(price)}/yr
                      </AppText>
                    </div>
                    <AppText variant="caption" color={colors.inkMuted}>
                      {PLAN_TAGLINES[tier]}
                    </AppText>
                  </button>

                  {/* Inline Plan Details & Subscribe Options (Immediately under chosen plan) */}
                  {selected ? (
                    <div
                      style={{
                        padding: spacing.md,
                        borderTop: `1px solid ${colors.primarySoft}`,
                        backgroundColor: colors.surface,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: spacing.md,
                      }}
                    >
                      {/* Price & Monthly Equivalent */}
                      <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm, flexWrap: 'wrap' }}>
                        <AppText variant="display" weight="bold" tabular>
                          {formatNaira(price)}
                        </AppText>
                        <AppText variant="caption" color={colors.inkMuted}>
                          per year ({formatNaira(monthly)}/month equivalent)
                        </AppText>
                      </div>

                      {/* Feature Bullets */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
                        {tierBullets.map((item) => (
                          <div key={item} style={{ display: 'flex', flexDirection: 'row', gap: spacing.sm, alignItems: 'center' }}>
                            <CheckIcon size={16} color={colors.success} />
                            <AppText variant="body" color={colors.inkMuted} style={{ flex: 1 }}>
                              {item}
                            </AppText>
                          </div>
                        ))}
                      </div>

                      {/* DOIK POINT Eligibility Mini-Bar for this Tier */}
                      <div
                        style={{
                          padding: spacing.sm,
                          borderRadius: radius.md,
                          backgroundColor: canUsePointsForTier ? colors.primaryTint : colors.surfaceMuted,
                          border: `1px solid ${canUsePointsForTier ? colors.primarySoft : colors.border}`,
                          display: 'flex',
                          flexDirection: 'column',
                          gap: spacing.xs,
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: spacing.xs }}>
                          <AppText variant="micro" weight="bold" color={colors.primaryDeep}>
                            DOIK POINT STATUS
                          </AppText>
                          <AppText
                            variant="caption"
                            weight="bold"
                            tabular
                            color={canUsePointsForTier ? colors.success : colors.inkMuted}
                          >
                            {doikPoints.toLocaleString()} / {tierCoinThreshold.toLocaleString()} pts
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
                              width: `${Math.min(100, Math.round((doikPoints / tierCoinThreshold) * 100))}%`,
                              height: '100%',
                              backgroundColor: canUsePointsForTier ? colors.success : colors.primary,
                              borderRadius: radius.full,
                              transition: 'width 0.3s ease',
                            }}
                          />
                        </div>

                        <AppText variant="caption" color={colors.inkMuted}>
                          {canUsePointsForTier
                            ? `Unlocked! Subscribe to ${PLAN_NAMES[tier]} free using ${tierCoinThreshold.toLocaleString()} pts${
                                doikPoints > tierCoinThreshold
                                  ? ` (${(doikPoints - tierCoinThreshold).toLocaleString()} pts stays in your wallet).`
                                  : '.'
                              }`
                            : `Need ${tierPointsNeeded.toLocaleString()} more DOIK POINT for ${PLAN_NAMES[tier]}. Top up instantly or pay by card.`}
                        </AppText>
                      </div>

                      {/* Tier Action Buttons */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
                        {canUsePointsForTier ? (
                          <Button
                            label={`Subscribe to ${PLAN_NAMES[tier]} with ${tierCoinThreshold.toLocaleString()} Points (Free)`}
                            variant="primary"
                            onPress={() => renewWithPoints(tier, tierCoinThreshold)}
                            loading={renew.isPending}
                          />
                        ) : (
                          <Button
                            label={`Top Up ${tierPointsNeeded.toLocaleString()} DOIK POINT to Subscribe`}
                            variant="primary"
                            icon={<PlusIcon size={18} color={colors.white} />}
                            onPress={() => setShowTopUpModal(true)}
                          />
                        )}

                        <Button
                          label={
                            readOnly
                              ? `Pay with Card / Paystack · ${PLAN_NAMES[tier]} (${formatNaira(price)})`
                              : `Pay with Card · ${activePlanKey === tier ? 'Extend' : 'Switch to'} ${PLAN_NAMES[tier]} (${formatNaira(price)}/yr)`
                          }
                          variant="secondary"
                          onPress={() => renewWithCash(tier)}
                          loading={renew.isPending}
                        />
                      </div>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>

          {/* DOIK POINT Wallet & Cash Payout Alternative */}
          <Card
            style={{
              gap: spacing.sm,
              backgroundColor: colors.surfaceWell,
              border: `1px solid ${colors.border}`,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: spacing.xs }}>
                <WalletIcon size={18} color={colors.primary} />
                <AppText variant="label" weight="bold">
                  DOIK POINT Wallet &amp; Cash Payout
                </AppText>
              </div>
              <AppText variant="label" weight="bold" tabular color={colors.primary}>
                {doikPoints.toLocaleString()} pts ({formatNaira(doikPoints)})
              </AppText>
            </div>

            <AppText variant="caption" color={colors.inkMuted}>
              Earn {basicBonus.toLocaleString()} (Basic), {standardBonus.toLocaleString()} (Standard),{' '}
              {premiumBonus.toLocaleString()} (Premium), or {premiumProBonus.toLocaleString()} (Premium Pro) DOIK POINT
              per subscribed referral, top up extra points via Paystack or bank transfer, or withdraw excess points to
              any Nigerian bank account (1 DOIK POINT = ₦1).
            </AppText>

            <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
              <Button
                label="Top Up DOIK POINT (Paystack / Bank Transfer)"
                variant="secondary"
                icon={<PlusIcon size={18} color={colors.ink} />}
                onPress={() => setShowTopUpModal(true)}
              />
              <Button
                label={`Request Cash Payout (${formatNaira(doikPoints)} available) →`}
                variant="secondary"
                icon={<WalletIcon size={18} color={colors.ink} />}
                onPress={() => navigate('/settings/referral')}
              />
            </div>
          </Card>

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
              Invite tailors to earn more DOIK POINT
            </AppText>
          </button>

          {/* Top Up Points Modal */}
          <TopUpPointsModal
            isOpen={showTopUpModal}
            onClose={() => setShowTopUpModal(false)}
            currentPoints={doikPoints}
            initialAmount={pointsNeeded > 0 ? pointsNeeded : 1000}
            targetPlanName={`${PLAN_NAMES[selectedPlan]} Annual`}
          />
        </>
      )}
    </Screen>
  );
}
