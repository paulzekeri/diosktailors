import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SkeletonList } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { repo } from '@/data';
import { adminKeys, categoryKeys } from '@/data/queryKeys';
import { useAuth } from '@/features/auth/AuthProvider';
import { referralBonusForPlan } from '@/features/plans/entitlements';
import { copyText } from '@/lib/clipboard';
import { formatNaira } from '@/lib/date';
import { colors, radius, spacing } from '@/theme';

export function AdminDashboardPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { session } = useAuth();
  const isFullAdmin = session?.adminRole === 'admin';

  const tailors = useQuery({
    queryKey: adminKeys.tailors(),
    queryFn: () => repo.admin.listTailors(),
  });

  const marketers = useQuery({
    queryKey: adminKeys.marketers(),
    queryFn: () => repo.admin.listMarketers(),
  });

  const payouts = useQuery({
    queryKey: adminKeys.payouts(),
    queryFn: () => repo.admin.listPayouts(),
  });

  const promos = useQuery({
    queryKey: adminKeys.promos(),
    queryFn: () => repo.admin.listPromos(),
  });

  const config = useQuery({
    queryKey: adminKeys.config(),
    queryFn: () => repo.admin.getConfig(),
  });

  const categories = useQuery({
    queryKey: categoryKeys.list(),
    queryFn: () => repo.categories.list(),
  });

  const adminTeam = useQuery({
    queryKey: adminKeys.adminUsers(),
    queryFn: () => repo.admin.listAdminUsers(),
    enabled: isFullAdmin,
  });

  const list = tailors.data ?? [];
  const totalTailors = list.length;
  const activeCount = list.filter(
    (t) => t.subscription?.status === 'active' || t.subscription?.status === 'trialing',
  ).length;
  const expiredCount = list.filter(
    (t) => t.subscription?.status === 'expired' || t.subscription?.status === 'cancelled',
  ).length;
  const totalCoins = list.reduce((acc, t) => acc + (t.doikCoins ?? 0), 0);

  const marketerList = marketers.data ?? [];
  const marketerCount = marketerList.length;
  const totalMarketerPoints = marketerList.reduce((acc, m) => acc + (m.doikPoints ?? 0), 0);
  const totalPointsLiability = totalCoins + totalMarketerPoints;

  const pendingPayouts = (payouts.data ?? []).filter(
    (p) => p.status === 'pending' || p.status === 'approved',
  );
  const pendingPayoutsNgn = pendingPayouts.reduce((acc, p) => acc + p.amountNgn, 0);

  const locationGroups = (() => {
    const counts = new Map<string, number>();
    for (const t of list) {
      const state = t.state?.trim();
      const country = t.country?.trim();
      const label = state ? `${state} (${country || 'Nigeria'})` : country || 'Unspecified';
      counts.set(label, (counts.get(label) ?? 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  })();

  const promoSlides = promos.data ?? [];
  const activeAdverts = promoSlides.filter((s) => s.active).length;
  const globalCategories = (categories.data ?? []).filter((c) => c.businessId === null).length;
  const cfg = config.data;

  async function copyDefaultCode() {
    const code = cfg?.defaultAdminReferralCode ?? 'DIOKS-ADMIN';
    const copied = await copyText(code);
    toast.show(
      copied
        ? { message: `Copied ${code}`, tone: 'success' }
        : { message: `Default code: ${code}` },
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.lg }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xxs }}>
        <AppText variant="h1">Overview</AppText>
        <AppText variant="body" color={colors.inkMuted}>
          System-wide metrics, marketer payout queue, studio locations, and platform configuration.
        </AppText>
      </div>

      {tailors.isLoading || config.isLoading ? (
        <SkeletonList rows={3} />
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
            gap: spacing.md,
          }}
        >
          <Card tone="brand" style={{ gap: spacing.xs }} texture>
            <AppText variant="micro" color={colors.primary}>
              REGISTERED STUDIOS
            </AppText>
            <AppText variant="display" weight="bold" tabular>
              {totalTailors}
            </AppText>
            <AppText variant="caption" color={colors.inkMuted}>
              {activeCount} active/trialing · {expiredCount} expired
            </AppText>
          </Card>

          <Card style={{ gap: spacing.xs }}>
            <AppText variant="micro" color={colors.inkSubtle}>
              FIELD MARKETERS
            </AppText>
            <AppText variant="display" weight="bold" tabular color={colors.ink}>
              {marketerCount}
            </AppText>
            <AppText variant="caption" color={colors.inkMuted}>
              {totalMarketerPoints.toLocaleString()} DOIK POINT accrued
            </AppText>
          </Card>

          <Card style={{ gap: spacing.xs }}>
            <AppText variant="micro" color={colors.inkSubtle}>
              TOTAL DOIK POINT
            </AppText>
            <AppText variant="display" weight="bold" tabular color={colors.primary}>
              {totalPointsLiability.toLocaleString()}
            </AppText>
            <AppText variant="caption" color={colors.inkMuted}>
              {totalCoins.toLocaleString()} studios · {totalMarketerPoints.toLocaleString()} marketers
            </AppText>
          </Card>

          <Card style={{ gap: spacing.xs }}>
            <AppText variant="micro" color={colors.inkSubtle}>
              PENDING PAYOUTS
            </AppText>
            <AppText
              variant="display"
              weight="bold"
              tabular
              color={pendingPayouts.length > 0 ? colors.warning : colors.success}
            >
              {formatNaira(pendingPayoutsNgn)}
            </AppText>
            <AppText variant="caption" color={colors.inkMuted}>
              {pendingPayouts.length} {pendingPayouts.length === 1 ? 'request' : 'requests'} awaiting Paystack
            </AppText>
          </Card>

          <Card style={{ gap: spacing.xs }}>
            <AppText variant="micro" color={colors.inkSubtle}>
              LOGIN ADVERTS
            </AppText>
            <AppText variant="display" weight="bold" tabular>
              {cfg?.promoEnabled ? activeAdverts : 0}
            </AppText>
            <AppText variant="caption" color={colors.inkMuted}>
              {cfg?.promoEnabled ? `${promoSlides.length} total slides` : 'Slider currently paused'}
            </AppText>
          </Card>
        </div>
      )}

      {cfg ? (
        <Card tone="brand" style={{ gap: spacing.sm }} texture>
          <div
            style={{
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: spacing.md,
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <AppText variant="micro" color={colors.primary}>
                DEFAULT SYSTEM REFERRAL CODE
              </AppText>
              <AppText variant="h2" color={colors.primaryDeep} style={{ letterSpacing: 1 }}>
                {cfg.defaultAdminReferralCode}
              </AppText>
              <AppText variant="caption" color={colors.inkMuted}>
                Assigned automatically when a tailor registers without an invite code. Annual Plans: Basic{' '}
                {formatNaira(cfg.basicPriceNgn ?? 3000)} · Standard{' '}
                {formatNaira(cfg.standardPriceNgn ?? 5000)} · Premium{' '}
                {formatNaira(cfg.premiumPriceNgn ?? 10000)} · Premium Pro{' '}
                {formatNaira(cfg.premiumProPriceNgn ?? 15000)} / {cfg.subscriptionDays} days · Referrals: Basic{' '}
                {referralBonusForPlan('basic', cfg).toLocaleString()} · Standard{' '}
                {referralBonusForPlan('standard', cfg).toLocaleString()} · Premium{' '}
                {referralBonusForPlan('premium', cfg).toLocaleString()} · Premium Pro{' '}
                {referralBonusForPlan('premium_pro', cfg).toLocaleString()} DOIK POINT.
              </AppText>
            </div>
            <Button
              label="Copy Code"
              variant="secondary"
              fullWidth={false}
              onPress={() => void copyDefaultCode()}
            />
          </div>
        </Card>
      ) : null}

      {/* Studios by Location */}
      <Card style={{ gap: spacing.sm }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <AppText variant="h3">Studios by Location</AppText>
          <AppText variant="caption" color={colors.inkMuted}>
            Geographic distribution across Nigeria, Ghana, and other regions.
          </AppText>
        </div>
        {locationGroups.length === 0 ? (
          <AppText variant="caption" color={colors.inkMuted}>
            No studio locations recorded yet.
          </AppText>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
              gap: spacing.xs,
            }}
          >
            {locationGroups.map(([loc, count]) => (
              <div
                key={loc}
                style={{
                  padding: spacing.sm,
                  borderRadius: radius.md,
                  backgroundColor: colors.surfaceMuted,
                  border: `1px solid ${colors.border}`,
                  display: 'flex',
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: spacing.xs,
                }}
              >
                <AppText variant="caption" weight="semiBold" numberOfLines={1}>
                  {loc}
                </AppText>
                <AppText variant="label" weight="bold" tabular color={colors.primary}>
                  {count}
                </AppText>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card style={{ gap: spacing.md }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <AppText variant="h3">{isFullAdmin ? 'Admin Controls' : 'Support Controls'}</AppText>
          <AppText variant="caption" color={colors.inkMuted}>
            {isFullAdmin
              ? 'Manage studios, marketer payouts, admin/support team, garment categories, adverts, and global annual defaults.'
              : 'Assist tailor studios with password resets & subscriptions, and inspect marketer payout status.'}
          </AppText>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
            gap: spacing.sm,
          }}
        >
          <button
            type="button"
            onClick={() => navigate('/admin/tailors')}
            style={{
              textAlign: 'left',
              padding: spacing.md,
              borderRadius: radius.md,
              backgroundColor: colors.surfaceMuted,
              border: `1px solid ${colors.border}`,
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
            }}
          >
            <AppText variant="label" weight="bold">
              Tailor Studios ({totalTailors})
            </AppText>
            <AppText variant="caption" color={colors.inkMuted}>
              {isFullAdmin
                ? 'Manage annual plans, DOIK POINT balances & password resets'
                : 'View studios, reset tailor passwords & update subscriptions'}
            </AppText>
          </button>

          <button
            type="button"
            onClick={() => navigate('/admin/marketers')}
            style={{
              textAlign: 'left',
              padding: spacing.md,
              borderRadius: radius.md,
              backgroundColor: colors.surfaceMuted,
              border: `1px solid ${colors.border}`,
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
            }}
          >
            <AppText variant="label" weight="bold">
              Marketers &amp; Payouts ({marketerCount})
            </AppText>
            <AppText variant="caption" color={colors.inkMuted}>
              {isFullAdmin
                ? 'Disburse DOIK POINT cash-outs via Paystack & audit marketer referrals'
                : 'View marketer referrals & payout request statuses (read-only)'}
            </AppText>
          </button>

          {isFullAdmin ? (
            <>
              <button
                type="button"
                onClick={() => navigate('/admin/team')}
                style={{
                  textAlign: 'left',
                  padding: spacing.md,
                  borderRadius: radius.md,
                  backgroundColor: colors.surfaceMuted,
                  border: `1px solid ${colors.border}`,
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4,
                }}
              >
                <AppText variant="label" weight="bold">
                  Admin &amp; Support Team ({(adminTeam.data ?? []).length})
                </AppText>
                <AppText variant="caption" color={colors.inkMuted}>
                  Add System Admin or Support users &amp; manage access
                </AppText>
              </button>

              <button
                type="button"
                onClick={() => navigate('/admin/categories')}
                style={{
                  textAlign: 'left',
                  padding: spacing.md,
                  borderRadius: radius.md,
                  backgroundColor: colors.surfaceMuted,
                  border: `1px solid ${colors.border}`,
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4,
                }}
              >
                <AppText variant="label" weight="bold">
                  Garment Categories ({globalCategories})
                </AppText>
                <AppText variant="caption" color={colors.inkMuted}>
                  Create, rename &amp; customize global measurement fields
                </AppText>
              </button>

              <button
                type="button"
                onClick={() => navigate('/admin/adverts')}
                style={{
                  textAlign: 'left',
                  padding: spacing.md,
                  borderRadius: radius.md,
                  backgroundColor: colors.surfaceMuted,
                  border: `1px solid ${colors.border}`,
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4,
                }}
              >
                <AppText variant="label" weight="bold">
                  Login Adverts ({activeAdverts} active)
                </AppText>
                <AppText variant="caption" color={colors.inkMuted}>
                  Design &amp; broadcast login graphic sliders
                </AppText>
              </button>

              <button
                type="button"
                onClick={() => navigate('/admin/settings')}
                style={{
                  textAlign: 'left',
                  padding: spacing.md,
                  borderRadius: radius.md,
                  backgroundColor: colors.surfaceMuted,
                  border: `1px solid ${colors.border}`,
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4,
                }}
              >
                <AppText variant="label" weight="bold">
                  System Settings &amp; Templates
                </AppText>
                <AppText variant="caption" color={colors.inkMuted}>
                  Edit annual tier pricing, DOIK POINT rules &amp; default WhatsApp messages
                </AppText>
              </button>
            </>
          ) : null}
        </div>
      </Card>
    </div>
  );
}
