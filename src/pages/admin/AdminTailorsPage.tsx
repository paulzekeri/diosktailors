import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SkeletonList } from '@/components/ui/Skeleton';
import { TextField } from '@/components/ui/TextField';
import { useToast } from '@/components/ui/Toast';
import { repo } from '@/data';
import { adminKeys, subscriptionKeys } from '@/data/queryKeys';
import type { PlanKey, SubscriptionStatus } from '@/data/types';
import { useAuth } from '@/features/auth/AuthProvider';
import { PLAN_NAMES, resolvePlanKey } from '@/features/plans/entitlements';
import { formatLongDate } from '@/lib/date';
import { formatStudioLocation } from '@/lib/locations';
import { colors, radius, spacing } from '@/theme';

type StatusFilter = 'all' | 'active' | 'trialing' | 'expired';
type TierFilter = 'all' | PlanKey;

export function AdminTailorsPage() {
  const { session } = useAuth();
  const isFullAdmin = session?.adminRole === 'admin';
  const queryClient = useQueryClient();
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [tierFilter, setTierFilter] = useState<TierFilter>('all');
  const [locationFilter, setLocationFilter] = useState<string>('all');
  const [selectedTailor, setSelectedTailor] = useState<{ id: string; userId: string; name: string } | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [coinAdjustment, setCoinAdjustment] = useState<Record<string, string>>({});

  const tailors = useQuery({
    queryKey: adminKeys.tailors(),
    queryFn: () => repo.admin.listTailors(),
  });

  const config = useQuery({
    queryKey: adminKeys.config(),
    queryFn: () => repo.admin.getConfig(),
  });

  const resetPasswordMutation = useMutation({
    mutationFn: ({ userId, password }: { userId: string; password: string }) =>
      repo.admin.resetTailorPassword(userId, password),
    onSuccess: () => {
      toast.show({ message: 'Tailor password reset successfully', tone: 'success' });
      setSelectedTailor(null);
      setNewPassword('');
    },
    onError: () => toast.show({ message: 'Could not reset password', tone: 'danger' }),
  });

  const updateCoinsMutation = useMutation({
    mutationFn: ({ businessId, coins }: { businessId: string; coins: number }) =>
      repo.admin.updateTailorCoins(businessId, coins),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: adminKeys.tailors() });
      toast.show({ message: 'DOIK POINT balance updated', tone: 'success' });
    },
    onError: () => toast.show({ message: 'Could not update points', tone: 'danger' }),
  });

  const updateSubscriptionMutation = useMutation({
    mutationFn: ({
      businessId,
      status,
      addDays,
      planKey,
    }: {
      businessId: string;
      status?: SubscriptionStatus;
      addDays?: number;
      planKey?: PlanKey;
    }) => repo.admin.updateTailorSubscription(businessId, { status, addDays, planKey }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: adminKeys.tailors() });
      void queryClient.invalidateQueries({ queryKey: subscriptionKeys.all });
      toast.show({ message: 'Subscription updated', tone: 'success' });
    },
    onError: () => toast.show({ message: 'Could not update subscription', tone: 'danger' }),
  });

  const subscriptionDays = config.data?.subscriptionDays ?? 365;
  const list = tailors.data ?? [];

  const locationOptions = useMemo(() => {
    const set = new Set<string>();
    for (const t of list) {
      const loc = t.state?.trim() || t.country?.trim();
      if (loc) set.add(loc);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [list]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return list.filter((t) => {
      const subStatus = t.subscription?.status ?? 'trialing';
      if (statusFilter === 'expired') {
        if (subStatus !== 'expired' && subStatus !== 'cancelled') return false;
      } else if (statusFilter !== 'all' && subStatus !== statusFilter) {
        return false;
      }

      const plan = resolvePlanKey(t.subscription);
      if (tierFilter !== 'all' && plan !== tierFilter) {
        return false;
      }

      if (locationFilter !== 'all') {
        const loc = t.state?.trim() || t.country?.trim() || '';
        if (loc !== locationFilter) return false;
      }

      if (!q) return true;
      return (
        t.businessName.toLowerCase().includes(q) ||
        (t.email ?? '').toLowerCase().includes(q) ||
        t.whatsappNumber.toLowerCase().includes(q) ||
        t.referralCode.toLowerCase().includes(q) ||
        (t.country ?? '').toLowerCase().includes(q) ||
        (t.state ?? '').toLowerCase().includes(q) ||
        (t.town ?? '').toLowerCase().includes(q)
      );
    });
  }, [list, search, statusFilter, tierFilter, locationFilter]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.lg }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xxs }}>
        <AppText variant="h1">Manage Tailor Studios</AppText>
        <AppText variant="body" color={colors.inkMuted}>
          Inspect tailors by tier and location, manage annual subscriptions, adjust DOIK POINT balances, and reset passwords.
        </AppText>
      </div>

      {/* Search & Filters */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
        <TextField
          label="Search Studios"
          value={search}
          onChangeText={setSearch}
          placeholder="Filter by studio, email, WhatsApp, referral code, or town/state..."
        />

        <div style={{ display: 'flex', flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
          {(
            [
              { id: 'all', label: `All (${list.length})` },
              {
                id: 'active',
                label: `Active (${list.filter((t) => t.subscription?.status === 'active').length})`,
              },
              {
                id: 'trialing',
                label: `Trialing (${list.filter((t) => (t.subscription?.status ?? 'trialing') === 'trialing').length})`,
              },
              {
                id: 'expired',
                label: `Expired (${list.filter((t) => t.subscription?.status === 'expired' || t.subscription?.status === 'cancelled').length})`,
              },
            ] as const
          ).map((tab) => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                style={{
                  minHeight: 40,
                  padding: '6px 12px',
                  borderRadius: radius.md,
                  backgroundColor: active ? colors.primaryTint : colors.surfaceMuted,
                  border: `1px solid ${active ? colors.primary : colors.border}`,
                  cursor: 'pointer',
                }}
              >
                <AppText
                  variant="caption"
                  weight={active ? 'bold' : 'semiBold'}
                  color={active ? colors.primaryDeep : colors.inkMuted}
                >
                  {tab.label}
                </AppText>
              </button>
            );
          })}
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: spacing.xs,
          }}
        >
          {(
            [
              { id: 'all', label: 'All Tiers' },
              { id: 'basic', label: 'Basic' },
              { id: 'standard', label: 'Standard' },
              { id: 'premium', label: 'Premium' },
              { id: 'premium_pro', label: 'Premium Pro' },
            ] as const
          ).map((tab) => {
            const active = tierFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTierFilter(tab.id)}
                style={{
                  minHeight: 38,
                  padding: '6px 12px',
                  borderRadius: radius.md,
                  backgroundColor: active ? colors.surface : colors.surfaceMuted,
                  border: `1px solid ${active ? colors.primary : colors.border}`,
                  cursor: 'pointer',
                }}
              >
                <AppText
                  variant="caption"
                  weight={active ? 'bold' : 'semiBold'}
                  color={active ? colors.primary : colors.inkMuted}
                >
                  {tab.label}
                </AppText>
              </button>
            );
          })}

          <select
            aria-label="Filter by studio state or country"
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            style={{
              minHeight: 38,
              padding: '6px 12px',
              borderRadius: radius.md,
              border: `1px solid ${colors.border}`,
              backgroundColor: colors.surfaceWell,
              color: colors.ink,
              fontSize: 13,
              fontWeight: 600,
              marginLeft: 'auto',
            }}
          >
            <option value="all">All Locations</option>
            {locationOptions.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>
        </div>
      </div>

      {tailors.isLoading ? (
        <SkeletonList rows={4} />
      ) : filtered.length === 0 ? (
        <Card style={{ textAlign: 'center', padding: spacing.xl }}>
          <AppText variant="body" color={colors.inkMuted}>
            No tailor studios match your filter.
          </AppText>
        </Card>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.md }}>
          {filtered.map((tailor) => {
            const currentCoins = tailor.doikCoins ?? 0;
            const inputVal = coinAdjustment[tailor.id] ?? currentCoins.toString();
            const subStatus = tailor.subscription?.status ?? 'trialing';
            const planKey = resolvePlanKey(tailor.subscription);
            const endDate =
              tailor.subscription?.currentPeriodEnd ?? tailor.subscription?.trialEndsAt;
            const isExpired = subStatus === 'expired' || subStatus === 'cancelled';

            return (
              <Card key={tailor.id} style={{ gap: spacing.md }}>
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'row',
                    alignItems: 'flex-start',
                    justifyContent: 'space-between',
                    gap: spacing.md,
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xxs, flex: 1, minWidth: 220 }}>
                    <AppText variant="h3">{tailor.businessName}</AppText>
                    <AppText variant="caption" color={colors.inkMuted}>
                      Location: {formatStudioLocation(tailor)}
                    </AppText>
                    <AppText variant="caption" color={colors.inkMuted}>
                      WhatsApp: {tailor.whatsappNumber} {tailor.email ? `· ${tailor.email}` : ''}
                    </AppText>
                    <AppText variant="caption" color={colors.primaryDeep}>
                      Referral Code: <span style={{ fontWeight: 700 }}>{tailor.referralCode}</span> ·{' '}
                      {tailor.referralCount ?? 0} subscribed invitees
                      {tailor.referredByCode ? ` · Invited via ${tailor.referredByCode}` : ''}
                    </AppText>
                    {endDate ? (
                      <AppText variant="caption" color={colors.inkSubtle}>
                        {subStatus === 'trialing' ? 'Trial ends' : 'Period ends'}: {formatLongDate(endDate)}
                      </AppText>
                    ) : null}
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
                    <div
                      style={{
                        padding: '4px 10px',
                        borderRadius: radius.sm,
                        backgroundColor: colors.surfaceMuted,
                        border: `1px solid ${colors.border}`,
                      }}
                    >
                      <AppText variant="caption" weight="bold" color={colors.ink}>
                        {PLAN_NAMES[planKey]}
                      </AppText>
                    </div>
                    <div
                      style={{
                        padding: '4px 10px',
                        borderRadius: radius.sm,
                        backgroundColor:
                          subStatus === 'active'
                            ? colors.successSoft
                            : isExpired
                              ? colors.dangerSoft
                              : colors.primaryTint,
                      }}
                    >
                      <AppText
                        variant="caption"
                        weight="semiBold"
                        color={
                          subStatus === 'active'
                            ? colors.success
                            : isExpired
                              ? colors.danger
                              : colors.primary
                        }
                      >
                        {subStatus}
                      </AppText>
                    </div>
                  </div>
                </div>

                {/* DOIK POINT Balance Row */}
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    backgroundColor: colors.surfaceMuted,
                    padding: spacing.sm,
                    borderRadius: radius.md,
                    gap: spacing.md,
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <AppText variant="micro" color={colors.inkSubtle}>
                      DOIK POINT BALANCE
                    </AppText>
                    <AppText variant="label" weight="bold" tabular color={colors.primary}>
                      {currentCoins.toLocaleString()} POINTS
                    </AppText>
                  </div>

                  {isFullAdmin ? (
                    <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
                      <input
                        type="number"
                        aria-label={`DOIK POINT for ${tailor.businessName}`}
                        value={inputVal}
                        onChange={(e) =>
                          setCoinAdjustment({ ...coinAdjustment, [tailor.id]: e.target.value })
                        }
                        style={{
                          width: 96,
                          minHeight: 40,
                          padding: '8px 10px',
                          borderRadius: radius.sm,
                          border: `1px solid ${colors.border}`,
                          fontSize: 14,
                          backgroundColor: colors.surfaceWell,
                          color: colors.ink,
                        }}
                      />
                      <Button
                        label="Set Points"
                        variant="secondary"
                        fullWidth={false}
                        onPress={() => {
                          const parsed = parseInt(inputVal, 10);
                          if (!isNaN(parsed)) {
                            updateCoinsMutation.mutate({ businessId: tailor.id, coins: parsed });
                          }
                        }}
                      />
                    </div>
                  ) : null}
                </div>

                {/* Subscription, Tier & Account Actions */}
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: spacing.xs,
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.xs }}>
                    <select
                      aria-label={`Plan tier for ${tailor.businessName}`}
                      value={planKey}
                      onChange={(e) =>
                        updateSubscriptionMutation.mutate({
                          businessId: tailor.id,
                          planKey: e.target.value as PlanKey,
                        })
                      }
                      style={{
                        minHeight: 44,
                        padding: '8px 12px',
                        borderRadius: radius.md,
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.surfaceWell,
                        color: colors.ink,
                        fontSize: 13,
                        fontWeight: 600,
                      }}
                    >
                      <option value="basic">Basic Plan</option>
                      <option value="standard">Standard Plan</option>
                      <option value="premium">Premium Plan</option>
                      <option value="premium_pro">Premium Pro Plan</option>
                    </select>
                    <Button
                      label={`Activate +${subscriptionDays}d`}
                      variant="secondary"
                      fullWidth={false}
                      onPress={() =>
                        updateSubscriptionMutation.mutate({
                          businessId: tailor.id,
                          status: 'active',
                          addDays: subscriptionDays,
                        })
                      }
                    />
                    <Button
                      label="+30d"
                      variant="ghost"
                      fullWidth={false}
                      onPress={() =>
                        updateSubscriptionMutation.mutate({
                          businessId: tailor.id,
                          status: 'active',
                          addDays: 30,
                        })
                      }
                    />
                    {!isExpired ? (
                      <Button
                        label="Mark Expired"
                        variant="ghost"
                        fullWidth={false}
                        onPress={() =>
                          updateSubscriptionMutation.mutate({
                            businessId: tailor.id,
                            status: 'expired',
                          })
                        }
                      />
                    ) : null}
                  </div>

                  <Button
                    label="Reset Password"
                    variant="ghost"
                    fullWidth={false}
                    onPress={() => {
                      setSelectedTailor({
                        id: tailor.id,
                        userId: tailor.userId,
                        name: tailor.businessName,
                      });
                      setNewPassword('');
                    }}
                  />
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Password Reset Modal */}
      {selectedTailor ? (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: spacing.md,
            zIndex: 1000,
          }}
          onClick={() => setSelectedTailor(null)}
        >
          <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: 400 }}>
            <Card style={{ width: '100%', gap: spacing.md }}>
              <AppText variant="h3">Reset Password for {selectedTailor.name}</AppText>
              <TextField
                label="New Password"
                value={newPassword}
                onChangeText={setNewPassword}
                placeholder="At least 8 characters"
                secureTextEntry
              />
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'row',
                  gap: spacing.sm,
                  justifyContent: 'flex-end',
                }}
              >
                <Button
                  label="Cancel"
                  variant="secondary"
                  fullWidth={false}
                  onPress={() => setSelectedTailor(null)}
                />
                <Button
                  label="Confirm Reset"
                  fullWidth={false}
                  onPress={() => {
                    if (newPassword.length >= 8) {
                      resetPasswordMutation.mutate({
                        userId: selectedTailor.userId,
                        password: newPassword,
                      });
                    } else {
                      toast.show({
                        message: 'Password must be at least 8 characters',
                        tone: 'danger',
                      });
                    }
                  }}
                  loading={resetPasswordMutation.isPending}
                />
              </div>
            </Card>
          </div>
        </div>
      ) : null}
    </div>
  );
}
