import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SkeletonList } from '@/components/ui/Skeleton';
import { TextField } from '@/components/ui/TextField';
import { useToast } from '@/components/ui/Toast';
import { repo } from '@/data';
import { adminKeys, marketerKeys } from '@/data/queryKeys';
import type { PayoutStatus } from '@/data/types';
import { useAuth } from '@/features/auth/AuthProvider';
import { formatLongDate, formatNaira } from '@/lib/date';
import { formatStudioLocation } from '@/lib/locations';
import { colors, radius, spacing } from '@/theme';

type PayoutFilter = 'all' | 'pending' | 'approved' | 'paid' | 'rejected';

export function AdminMarketersPage() {
  const { session } = useAuth();
  const isFullAdmin = session?.adminRole === 'admin';
  const queryClient = useQueryClient();
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [payoutFilter, setPayoutFilter] = useState<PayoutFilter>('all');
  const [pointAdjustment, setPointAdjustment] = useState<Record<string, string>>({});
  const [batchPaying, setBatchPaying] = useState(false);

  const marketersQuery = useQuery({
    queryKey: adminKeys.marketers(),
    queryFn: () => repo.admin.listMarketers(),
  });

  const payoutsQuery = useQuery({
    queryKey: adminKeys.payouts(),
    queryFn: () => repo.admin.listPayouts(),
  });

  const updatePointsMutation = useMutation({
    mutationFn: ({ marketerId, points }: { marketerId: string; points: number }) =>
      repo.admin.updateMarketerPoints(marketerId, points),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: adminKeys.marketers() });
      void queryClient.invalidateQueries({ queryKey: marketerKeys.profile() });
      toast.show({ message: 'DOIK POINT balance updated', tone: 'success' });
    },
    onError: () => toast.show({ message: 'Could not update points', tone: 'danger' }),
  });

  const processPayoutMutation = useMutation({
    mutationFn: ({
      payoutId,
      status,
      viaPaystack,
    }: {
      payoutId: string;
      status: PayoutStatus;
      viaPaystack?: boolean;
    }) => repo.admin.processPayout(payoutId, { status, viaPaystack }),
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({ queryKey: adminKeys.payouts() });
      void queryClient.invalidateQueries({ queryKey: adminKeys.marketers() });
      void queryClient.invalidateQueries({ queryKey: marketerKeys.all });
      toast.show({
        message:
          updated.status === 'paid' && updated.paystackReference
            ? `Paid ${formatNaira(updated.amountNgn)} via Paystack (${updated.paystackReference})`
            : updated.status === 'rejected'
              ? `Request rejected — ${updated.pointsRequested.toLocaleString()} DOIK POINT refunded`
              : `Payout marked ${updated.status}`,
        tone: updated.status === 'rejected' ? 'default' : 'success',
      });
    },
    onError: () => toast.show({ message: 'Could not process payout', tone: 'danger' }),
  });

  const marketers = marketersQuery.data ?? [];
  const payouts = payoutsQuery.data ?? [];

  const approvedPayouts = useMemo(
    () => payouts.filter((p) => p.status === 'approved'),
    [payouts],
  );
  const pendingPayouts = useMemo(
    () => payouts.filter((p) => p.status === 'pending'),
    [payouts],
  );
  const approvedTotalNgn = approvedPayouts.reduce((sum, p) => sum + p.amountNgn, 0);
  const pendingTotalNgn = pendingPayouts.reduce((sum, p) => sum + p.amountNgn, 0);

  const filteredPayouts = useMemo(() => {
    if (payoutFilter === 'all') return payouts;
    return payouts.filter((p) => p.status === payoutFilter);
  }, [payouts, payoutFilter]);

  const filteredMarketers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return marketers;
    return marketers.filter((m) => {
      const loc = formatStudioLocation(m).toLowerCase();
      return (
        m.fullName.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.referralCode.toLowerCase().includes(q) ||
        loc.includes(q)
      );
    });
  }, [marketers, search]);

  async function payAllApprovedViaPaystack() {
    if (approvedPayouts.length === 0) return;
    setBatchPaying(true);
    try {
      for (const req of approvedPayouts) {
        await repo.admin.processPayout(req.id, { status: 'paid', viaPaystack: true });
      }
      await queryClient.invalidateQueries({ queryKey: adminKeys.payouts() });
      await queryClient.invalidateQueries({ queryKey: adminKeys.marketers() });
      await queryClient.invalidateQueries({ queryKey: marketerKeys.all });
      toast.show({
        message: `Paystack transfer completed for ${approvedPayouts.length} payout(s) (${formatNaira(approvedTotalNgn)})`,
        tone: 'success',
      });
    } catch {
      toast.show({ message: 'Batch Paystack transfer encountered an error', tone: 'danger' });
    } finally {
      setBatchPaying(false);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.lg }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xxs }}>
        <AppText variant="h1">Marketers &amp; Payouts</AppText>
        <AppText variant="body" color={colors.inkMuted}>
          Marketers sign up on the public registration page and get their referral code automatically. Review referrals, balances, and Paystack cashouts here.
        </AppText>
      </div>

      {/* Payout Summary & Paystack Batch Action */}
      <Card tone="brand" style={{ gap: spacing.md }} texture>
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
              PAYOUT DISBURSEMENT QUEUE
            </AppText>
            <AppText variant="h3" tabular>
              {pendingPayouts.length} pending ({formatNaira(pendingTotalNgn)}) · {approvedPayouts.length} approved ({formatNaira(approvedTotalNgn)})
            </AppText>
            <AppText variant="caption" color={colors.inkMuted}>
              1 DOIK POINT = ₦1. {isFullAdmin ? 'Approve pending cashouts first, then settle via Paystack in one batch.' : 'View-only queue for Support staff — Paystack disbursements require a full System Admin.'}
            </AppText>
          </div>

          {isFullAdmin ? (
            <Button
              label={
                approvedPayouts.length > 0
                  ? `Pay all approved via Paystack (${formatNaira(approvedTotalNgn)})`
                  : 'Pay all approved via Paystack'
              }
              fullWidth={false}
              loading={batchPaying}
              disabled={approvedPayouts.length === 0 || processPayoutMutation.isPending}
              onPress={() => void payAllApprovedViaPaystack()}
            />
          ) : null}
        </div>
      </Card>

      {/* Payout Queue Section */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
        <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: spacing.sm }}>
          <AppText variant="h2">Payout Requests ({payouts.length})</AppText>
          <div style={{ display: 'flex', flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
            {(
              [
                { id: 'all', label: `All (${payouts.length})` },
                { id: 'pending', label: `Pending (${pendingPayouts.length})` },
                { id: 'approved', label: `Approved (${approvedPayouts.length})` },
                { id: 'paid', label: `Paid (${payouts.filter((p) => p.status === 'paid').length})` },
                { id: 'rejected', label: `Rejected (${payouts.filter((p) => p.status === 'rejected').length})` },
              ] as const
            ).map((tab) => {
              const active = payoutFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPayoutFilter(tab.id)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: radius.full,
                    backgroundColor: active ? colors.primaryTint : colors.surfaceMuted,
                    border: `1px solid ${active ? colors.primary : colors.border}`,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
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
        </div>

        {payoutsQuery.isLoading ? (
          <SkeletonList rows={2} />
        ) : filteredPayouts.length === 0 ? (
          <Card style={{ padding: spacing.lg, textAlign: 'center' }}>
            <AppText variant="body" color={colors.inkMuted}>
              No payout requests match this filter.
            </AppText>
          </Card>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
            {filteredPayouts.map((req) => {
              const statusTone =
                req.status === 'paid'
                  ? { bg: colors.successSoft, fg: colors.success }
                  : req.status === 'rejected'
                    ? { bg: colors.dangerSoft, fg: colors.danger }
                    : req.status === 'approved'
                      ? { bg: colors.primaryTint, fg: colors.primaryDeep }
                      : { bg: colors.warningSoft, fg: colors.warning };

              return (
                <Card key={req.id} style={{ gap: spacing.sm }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: spacing.md }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                      <AppText variant="label" weight="bold">
                        {req.marketerName} · {formatNaira(req.amountNgn)}
                      </AppText>
                      <AppText variant="caption" color={colors.inkMuted} tabular>
                        {req.pointsRequested.toLocaleString()} DOIK POINT · {req.marketerEmail}
                      </AppText>
                      <AppText variant="caption" color={colors.ink}>
                        Bank: {req.bankName} · {req.accountNumber} ({req.accountName})
                      </AppText>
                      {req.cryptoWalletAddress ? (
                        <AppText variant="caption" color={colors.inkMuted}>
                          Wallet: {req.cryptoWalletAddress}
                        </AppText>
                      ) : null}
                      <AppText variant="caption" color={colors.inkSubtle}>
                        Requested {formatLongDate(req.requestedAt)}
                        {req.paystackReference ? ` · Ref: ${req.paystackReference}` : ''}
                      </AppText>
                    </div>

                    <div
                      style={{
                        padding: '4px 10px',
                        borderRadius: radius.sm,
                        backgroundColor: statusTone.bg,
                        flexShrink: 0,
                      }}
                    >
                      <AppText variant="caption" weight="semiBold" color={statusTone.fg}>
                        {req.status.toUpperCase()}
                      </AppText>
                    </div>
                  </div>

                  {isFullAdmin && (req.status === 'pending' || req.status === 'approved') ? (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: spacing.xs }}>
                      {req.status === 'pending' ? (
                        <Button
                          label="Approve"
                          variant="secondary"
                          fullWidth={false}
                          disabled={processPayoutMutation.isPending || batchPaying}
                          onPress={() =>
                            processPayoutMutation.mutate({ payoutId: req.id, status: 'approved' })
                          }
                        />
                      ) : null}
                      <Button
                        label="Pay via Paystack"
                        fullWidth={false}
                        disabled={processPayoutMutation.isPending || batchPaying}
                        onPress={() =>
                          processPayoutMutation.mutate({
                            payoutId: req.id,
                            status: 'paid',
                            viaPaystack: true,
                          })
                        }
                      />
                      <Button
                        label="Mark Paid (Manual)"
                        variant="secondary"
                        fullWidth={false}
                        disabled={processPayoutMutation.isPending || batchPaying}
                        onPress={() =>
                          processPayoutMutation.mutate({
                            payoutId: req.id,
                            status: 'paid',
                            viaPaystack: false,
                          })
                        }
                      />
                      <Button
                        label="Reject & Refund"
                        variant="ghost"
                        fullWidth={false}
                        disabled={processPayoutMutation.isPending || batchPaying}
                        onPress={() =>
                          processPayoutMutation.mutate({ payoutId: req.id, status: 'rejected' })
                        }
                      />
                    </div>
                  ) : null}
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Marketers Roster */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
        <AppText variant="h2">Registered Marketers ({marketers.length})</AppText>
        <TextField
          label="Search Marketers"
          value={search}
          onChangeText={setSearch}
          placeholder="Search by name, email, referral code, state, or town..."
        />

        {marketersQuery.isLoading ? (
          <SkeletonList rows={3} />
        ) : filteredMarketers.length === 0 ? (
          <Card style={{ padding: spacing.lg, textAlign: 'center' }}>
            <AppText variant="body" color={colors.inkMuted}>
              No marketers match your search.
            </AppText>
          </Card>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.md }}>
            {filteredMarketers.map((mkt) => {
              const inputVal = pointAdjustment[mkt.id] ?? String(mkt.doikPoints ?? 0);
              const loc = formatStudioLocation(mkt);
              return (
                <Card key={mkt.id} style={{ gap: spacing.md }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: spacing.md, flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                      <AppText variant="h3">{mkt.fullName}</AppText>
                      <AppText variant="caption" color={colors.inkMuted}>
                        {mkt.email}
                        {mkt.phoneNumber ? ` · ${mkt.phoneNumber}` : ''}
                      </AppText>
                      {loc ? (
                        <AppText variant="caption" color={colors.inkMuted}>
                          Location: {loc}
                        </AppText>
                      ) : null}
                      <AppText variant="caption" color={colors.primaryDeep} tabular>
                        Code: <span style={{ fontWeight: 700 }}>{mkt.referralCode}</span> ·{' '}
                        {mkt.subscribedCount} subscribed / {mkt.referralCount} referrals
                        {mkt.pendingPayoutNgn > 0 ? ` · ${formatNaira(mkt.pendingPayoutNgn)} pending payout` : ''}
                      </AppText>
                    </div>
                  </div>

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
                        {(mkt.doikPoints ?? 0).toLocaleString()} DOIK POINT ({formatNaira(mkt.doikPoints ?? 0)})
                      </AppText>
                    </div>

                    {isFullAdmin ? (
                      <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
                        <input
                          type="number"
                          aria-label={`DOIK POINT for ${mkt.fullName}`}
                          value={inputVal}
                          onChange={(e) =>
                            setPointAdjustment({ ...pointAdjustment, [mkt.id]: e.target.value })
                          }
                          style={{
                            width: 96,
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
                          loading={updatePointsMutation.isPending}
                          onPress={() => {
                            const parsed = parseInt(inputVal, 10);
                            if (!isNaN(parsed)) {
                              updatePointsMutation.mutate({ marketerId: mkt.id, points: parsed });
                            }
                          }}
                        />
                      </div>
                    ) : null}
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
