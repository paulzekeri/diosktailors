import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';

import { Screen } from '@/components/layout/Screen';
import { TopUpPointsModal } from '@/components/subscription/TopUpPointsModal';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { SkeletonList } from '@/components/ui/Skeleton';
import { TextField } from '@/components/ui/TextField';
import { useToast } from '@/components/ui/Toast';
import { MessageCircleIcon, PlusIcon, SparklesIcon, WalletIcon } from '@/components/ui/icons';
import { repo, toRepositoryError } from '@/data';
import { businessKeys, systemKeys } from '@/data/queryKeys';
import { PLAN_NAMES, referralBonusForPlan } from '@/features/plans/entitlements';
import { useBusiness, useReferrals } from '@/features/settings/queries';
import { copyText } from '@/lib/clipboard';
import { formatLongDate, formatNaira, formatShortDate } from '@/lib/date';
import { goBack, openExternalUrl } from '@/lib/navigation';
import { alpha, colors, layout, radius, spacing } from '@/theme';

const STATUS_STYLE = {
  pending: { bg: colors.warningSoft, fg: colors.warning, label: 'Pending Review' },
  approved: { bg: colors.infoSoft, fg: colors.info, label: 'Approved' },
  paid: { bg: colors.successSoft, fg: colors.success, label: 'Paid to Bank' },
  rejected: { bg: colors.dangerSoft, fg: colors.danger, label: 'Rejected & Refunded' },
} as const;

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

  const payoutsQuery = useQuery({
    queryKey: ['studio-payouts', business.data?.id],
    queryFn: () => repo.referrals.listPayouts(),
    enabled: Boolean(business.data?.id),
  });

  const [showWithdrawForm, setShowWithdrawForm] = useState(false);
  const [showTopUpModal, setShowTopUpModal] = useState(false);
  const [withdrawPts, setWithdrawPts] = useState('');
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState('');
  const [note, setNote] = useState('');

  const planPriceNgn = systemConfig.data?.basicPriceNgn ?? systemConfig.data?.subscriptionPriceNgn ?? 3000;
  const basicBonus = referralBonusForPlan('basic', systemConfig.data);
  const standardBonus = referralBonusForPlan('standard', systemConfig.data);
  const premiumBonus = referralBonusForPlan('premium', systemConfig.data);
  const premiumProBonus = referralBonusForPlan('premium_pro', systemConfig.data);
  const coinRenewalThreshold = systemConfig.data?.coinRedemptionThreshold ?? 3000;
  const minPayoutPoints = systemConfig.data?.minPayoutPoints ?? 2000;

  const code = business.data?.referralCode ?? '—';
  const invite = `Hello! I run my tailoring studio with DIOKS FashionSuite — customer measurements, jobs and delivery reminders in one place. Register with my referral code ${code}:`;
  const joined = referrals.data ?? [];
  const subscribedFriends = joined.filter((r) => r.status === 'subscribed').length;
  const doikPoints = business.data?.doikCoins ?? subscribedFriends * basicBonus;
  const canRenewWithPoints = doikPoints >= coinRenewalThreshold;
  const canWithdrawCash = doikPoints >= minPayoutPoints;

  const payoutList = payoutsQuery.data ?? [];

  const requestPayoutMutation = useMutation({
    mutationFn: () => {
      const pts = Math.floor(Number(withdrawPts) || 0);
      if (pts < minPayoutPoints) {
        throw new Error(`Minimum cash withdrawal is ${minPayoutPoints.toLocaleString()} DOIK POINT.`);
      }
      if (pts > doikPoints) {
        throw new Error(`Insufficient balance. You have ${doikPoints.toLocaleString()} DOIK POINT available.`);
      }
      if (!bankName.trim() || !accountNumber.trim() || !accountName.trim()) {
        throw new Error('Please enter your destination Bank Name, Account Number, and Account Name.');
      }
      return repo.referrals.requestPayout({
        pointsRequested: pts,
        bankName: bankName.trim(),
        accountNumber: accountNumber.trim(),
        accountName: accountName.trim(),
        note: note.trim() || undefined,
      });
    },
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: businessKeys.all });
      void client.invalidateQueries({ queryKey: ['studio-payouts'] });
      setShowWithdrawForm(false);
      setWithdrawPts('');
      setNote('');
      toast.show({
        message: 'Withdrawal request submitted! Admin will disburse funds directly to your bank account.',
        tone: 'success',
      });
    },
    onError: (err) => {
      const mapped = toRepositoryError(err);
      toast.show({ message: mapped.message || 'Could not submit withdrawal request', tone: 'danger' });
    },
  });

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
    const updated = doikPoints + basicBonus;
    try {
      await repo.business.save({ doikCoins: updated });
      await client.invalidateQueries({ queryKey: businessKeys.all });
      toast.show({
        message: `+${basicBonus.toLocaleString()} DOIK POINT added (Test subscriber). Total: ${updated.toLocaleString()} DOIK POINT`,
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
          Earn {basicBonus.toLocaleString()} (Basic), {standardBonus.toLocaleString()} (Standard),{' '}
          {premiumBonus.toLocaleString()} (Premium), or {premiumProBonus.toLocaleString()} (Premium Pro) DOIK POINT
          when an invited tailor subscribes.
        </AppText>
      </div>

      {business.isLoading ? (
        <SkeletonList rows={2} />
      ) : (
        <>
          {/* Referral Code Card */}
          <Card tone="brand" style={{ gap: spacing.sm }} texture>
            <AppText variant="micro" color={colors.primary}>
              Your unique referral code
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
              Invited tailors enter this code during registration or studio setup.
            </AppText>
          </Card>

          {/* DOIK POINT Balance Card */}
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
                1 DOIK POINT = ₦1
              </AppText>
            </div>

            <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'baseline', gap: spacing.xs }}>
              <AppText variant="display" weight="bold" tabular color={colors.primary}>
                {doikPoints.toLocaleString()}
              </AppText>
              <AppText variant="label" weight="semiBold" color={colors.inkMuted}>
                DOIK POINT (Cash Value: ₦{doikPoints.toLocaleString()})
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
                ? `You have reached ${doikPoints.toLocaleString()} DOIK POINT! You have two flexible options: subscribe/renew your studio plan for free, or request a cash payout directly to your bank account.`
                : `Earn ${basicBonus.toLocaleString()}–${premiumProBonus.toLocaleString()} DOIK POINT per subscriber depending on their plan. Use points to subscribe free to any plan tier (from ${coinRenewalThreshold.toLocaleString()} pts), or request a cash payout once you reach ${minPayoutPoints.toLocaleString()} points.`}
            </AppText>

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
                marginTop: spacing.xxs,
              }}
            >
              <AppText variant="caption" weight="semiBold" color={colors.primary}>
                + Simulate +{basicBonus.toLocaleString()} DOIK POINT (Test referral subscriber)
              </AppText>
            </button>
          </Card>

          {/* Option 1: Use Points to Subscribe (Any Plan Tier) */}
          <Card
            tone="brand"
            style={{
              gap: spacing.sm,
              backgroundColor: colors.primaryTint,
              borderColor: colors.primarySoft,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: spacing.xs }}>
              <SparklesIcon size={20} color={colors.primary} />
              <AppText variant="label" weight="bold" color={colors.primaryDeep}>
                OPTION 1 · USE POINTS TO SUBSCRIBE (ANY PLAN TIER)
              </AppText>
            </div>
            <AppText variant="body" color={colors.ink}>
              Tailors can use points to subscribe to <strong>any plan tier</strong>: Basic (3,000 pts), Standard (5,000 pts),
              Premium (10,000 pts), or Premium Pro (15,000 pts). If you have 6,000 pts, you can subscribe to Standard
              (5,000 pts) and retain 1,000 pts! If you want a higher tier, top up the difference anytime.
            </AppText>
            <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs, paddingTop: spacing.xxs }}>
              <Button
                label="Choose Plan & Subscribe with Points →"
                variant="primary"
                onPress={() => navigate('/settings/subscription')}
              />
              <Button
                label="Top Up DOIK POINT (Paystack / Transfer)"
                variant="secondary"
                icon={<PlusIcon size={18} color={colors.ink} />}
                onPress={() => setShowTopUpModal(true)}
              />
            </div>
          </Card>

          {/* Option 2: Request Cash Payout to Bank */}
          <Card
            style={{
              gap: spacing.sm,
              backgroundColor: colors.surfaceWell,
              border: `1.5px solid ${showWithdrawForm ? colors.primary : colors.border}`,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: spacing.xs }}>
              <WalletIcon size={20} color={colors.primary} />
              <AppText variant="label" weight="bold">
                OPTION 2 · REQUEST CASH PAYOUT TO BANK
              </AppText>
            </div>
            <AppText variant="body" color={colors.inkMuted}>
              Prefer cash in your bank account? Tailors can withdraw referral earnings straight to any Nigerian bank
              account at 1 DOIK POINT = ₦1.
            </AppText>
            <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs, paddingTop: spacing.xxs }}>
              <Button
                label={
                  showWithdrawForm
                    ? 'Close Payout Request Form'
                    : `Request Cash Payout (${formatNaira(doikPoints)} available)`
                }
                variant={showWithdrawForm ? 'secondary' : canWithdrawCash ? 'primary' : 'secondary'}
                icon={<WalletIcon size={18} color={showWithdrawForm ? colors.ink : canWithdrawCash ? colors.white : colors.ink} />}
                onPress={() => {
                  if (!canWithdrawCash) {
                    toast.show({
                      message: `You need at least ${minPayoutPoints.toLocaleString()} DOIK POINT (₦${minPayoutPoints.toLocaleString()}) to request a cash payout.`,
                      tone: 'danger',
                    });
                    return;
                  }
                  setShowWithdrawForm((prev) => !prev);
                  if (!withdrawPts) setWithdrawPts(String(doikPoints));
                }}
              />
              {!canWithdrawCash ? (
                <AppText variant="caption" color={colors.inkSubtle}>
                  Minimum payout threshold: {minPayoutPoints.toLocaleString()} DOIK POINT ({formatNaira(minPayoutPoints)}).
                </AppText>
              ) : null}
            </div>
          </Card>

          {/* Cash Withdrawal Form (Expandable) */}
          {showWithdrawForm ? (
            <Card style={{ gap: spacing.md, border: `1.5px solid ${colors.primarySoft}` }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <AppText variant="h3">Request Bank Payout</AppText>
                <AppText variant="caption" color={colors.inkMuted}>
                  Funds are disbursed directly to your Nigerian bank account via Paystack transfer or direct bank transfer.
                </AppText>
              </div>

              <TextField
                label={`Points to withdraw (Min ${minPayoutPoints.toLocaleString()})`}
                value={withdrawPts}
                onChangeText={setWithdrawPts}
                keyboardType="numeric"
                placeholder={String(doikPoints)}
                helper={`Amount in Naira: ₦${(Number(withdrawPts) || 0).toLocaleString()}`}
              />

              <TextField
                label="Bank Name"
                value={bankName}
                onChangeText={setBankName}
                placeholder="e.g. GTBank, Access Bank, Zenith, Kuda"
              />

              <TextField
                label="Account Number (NUBAN)"
                value={accountNumber}
                onChangeText={setAccountNumber}
                keyboardType="number-pad"
                placeholder="0123456789"
              />

              <TextField
                label="Account Name"
                value={accountName}
                onChangeText={setAccountName}
                placeholder="Full name as registered on your bank account"
              />

              <TextField
                label="Note for Admin (optional)"
                value={note}
                onChangeText={setNote}
                placeholder="e.g. Studio referral cash withdrawal"
              />

              <div style={{ display: 'flex', flexDirection: 'row', gap: spacing.sm, justifyContent: 'flex-end' }}>
                <Button
                  label="Cancel"
                  variant="ghost"
                  fullWidth={false}
                  onPress={() => setShowWithdrawForm(false)}
                />
                <Button
                  label={`Submit Withdrawal (₦${(Number(withdrawPts) || 0).toLocaleString()})`}
                  fullWidth={false}
                  loading={requestPayoutMutation.isPending}
                  onPress={() => requestPayoutMutation.mutate()}
                />
              </div>
            </Card>
          ) : null}

          {/* Studio Cash Withdrawal History */}
          {payoutList.length > 0 ? (
            <Card style={{ gap: spacing.md }}>
              <AppText variant="h3">Withdrawal Requests History ({payoutList.length})</AppText>
              <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
                {payoutList.map((req) => {
                  const meta = STATUS_STYLE[req.status];
                  return (
                    <div
                      key={req.id}
                      style={{
                        padding: spacing.md,
                        borderRadius: radius.sm,
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.surfaceMuted,
                        display: 'flex',
                        flexWrap: 'wrap',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        gap: spacing.sm,
                      }}
                    >
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                        <AppText variant="label" tabular weight="bold">
                          ₦{req.amountNgn.toLocaleString()} ({req.pointsRequested.toLocaleString()} DOIK POINT)
                        </AppText>
                        <AppText variant="caption" color={colors.inkMuted}>
                          {req.bankName} · {req.accountNumber} ({req.accountName})
                        </AppText>
                        <AppText variant="caption" color={colors.inkSubtle}>
                          Requested {formatLongDate(req.requestedAt)}
                          {req.paystackReference ? ` · Ref: ${req.paystackReference}` : ''}
                        </AppText>
                      </div>

                      <span
                        style={{
                          paddingLeft: spacing.sm,
                          paddingRight: spacing.sm,
                          paddingTop: 4,
                          paddingBottom: 4,
                          borderRadius: radius.sm,
                          backgroundColor: meta.bg,
                          color: meta.fg,
                          fontSize: 12,
                          fontWeight: 700,
                          border: `1px solid ${alpha(meta.fg, 0.25)}`,
                        }}
                      >
                        {meta.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </Card>
          ) : null}

          {/* Friends Who Joined Section */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
            <AppText variant="h3">Friends who joined ({joined.length})</AppText>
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
                    <AppText variant="label" weight="semiBold">
                      {referral.inviteeBusinessName}
                    </AppText>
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
                      ? `${referral.subscribedPlan ? `${PLAN_NAMES[referral.subscribedPlan]} · ` : ''}+${(referral.pointsAwarded ?? basicBonus).toLocaleString()} DOIK POINT`
                      : 'On 14-day trial'}
                  </AppText>
                </Card>
              ))
            )}
          </div>

          {/* How It Works Card */}
          <Card style={{ gap: spacing.md }}>
            <AppText variant="micro" color={colors.inkSubtle}>
              How referral earnings work
            </AppText>
            {[
              'Share your unique referral code with another tailor or studio owner.',
              'They enter your code when signing up and start their 14-day free trial.',
              `When they subscribe (from ${formatNaira(planPriceNgn)}/year), your studio earns ${basicBonus.toLocaleString()} DOIK POINT for Basic, ${standardBonus.toLocaleString()} for Standard, ${premiumBonus.toLocaleString()} for Premium, or ${premiumProBonus.toLocaleString()} for Premium Pro.`,
              `You can redeem points for a 100% Free Annual Studio Renewal (from ${coinRenewalThreshold.toLocaleString()} pts), OR withdraw cash directly to your bank account once you reach ${minPayoutPoints.toLocaleString()} points!`,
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

          {/* Top Up Points Modal */}
          <TopUpPointsModal
            isOpen={showTopUpModal}
            onClose={() => setShowTopUpModal(false)}
            currentPoints={doikPoints}
            initialAmount={1000}
          />
        </>
      )}
    </Screen>
  );
}
