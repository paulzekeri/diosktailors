import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { ReadOnlyBanner } from '@/components/ui/ReadOnlyBanner';
import { SkeletonList } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { repositoryErrorCopy, toRepositoryError, type Customer } from '@/data';
import { useDeletedCustomers, usePurgeCustomer, useRestoreCustomer } from '@/features/customers/queries';
import { useReadOnly } from '@/features/subscription/queries';
import { formatShortDate } from '@/lib/date';
import { goBack } from '@/lib/navigation';
import { formatPhoneDisplay } from '@/lib/phone';
import { TRASH_RETENTION_DAYS, isExpiring, trashExpiryLabel } from '@/lib/trash';
import { colors, layout, radius, spacing } from '@/theme';

/**
 * The 30-day recycle bin for soft-deleted customers.
 */
export function TrashPage() {
  const navigate = useNavigate();
  const toast = useToast();

  const readOnly = useReadOnly();
  const deleted = useDeletedCustomers();
  const restore = useRestoreCustomer();
  const purge = usePurgeCustomer();

  const [pending, setPending] = useState<Customer | null>(null);

  const rows = deleted.data ?? [];

  function report(error: unknown) {
    toast.show({
      message: repositoryErrorCopy[toRepositoryError(error).code],
      tone: 'danger',
      duration: 6000,
    });
  }

  return (
    <div style={{ position: 'relative', flex: 1, height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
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
          <AppText variant="h1">Recently deleted</AppText>
          <AppText variant="body" color={colors.inkMuted}>
            {`Kept for ${TRASH_RETENTION_DAYS} days with their measurements and jobs, then removed for good.`}
          </AppText>
        </div>

        {readOnly ? (
          <ReadOnlyBanner
            onRenew={() => navigate('/settings/subscription')}
            message="Renew to restore or delete these records. Nothing is removed while you are read-only."
          />
        ) : null}

        {deleted.isLoading ? (
          <SkeletonList rows={3} />
        ) : deleted.isError ? (
          <EmptyState
            tone="error"
            title="Could not load the bin"
            description={repositoryErrorCopy[toRepositoryError(deleted.error).code]}
            actionLabel="Try again"
            onAction={() => void deleted.refetch()}
          />
        ) : rows.length === 0 ? (
          <EmptyState
            title="Nothing deleted"
            description="Customers you delete appear here, with everything still attached, for 30 days."
          />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
            {rows.map((customer) => {
              const expiring = customer.deletedAt ? isExpiring(customer.deletedAt) : false;

              return (
                <Card key={customer.id} style={{ gap: spacing.md }} accent={expiring ? 'danger' : undefined}>
                  <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
                    <Avatar name={customer.fullName} uri={customer.photoUrl} size="md" />
                    <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: spacing.xxs }}>
                      <AppText variant="label" numberOfLines={1}>
                        {customer.fullName}
                      </AppText>
                      <AppText variant="caption" color={colors.inkMuted} numberOfLines={1}>
                        {formatPhoneDisplay(customer.phoneE164)}
                        {customer.deletedAt ? ` · deleted ${formatShortDate(customer.deletedAt)}` : ''}
                      </AppText>
                      <div
                        style={{
                          alignSelf: 'flex-start',
                          paddingLeft: spacing.sm,
                          paddingRight: spacing.sm,
                          paddingTop: spacing.xxs,
                          paddingBottom: spacing.xxs,
                          borderRadius: radius.full,
                          backgroundColor: colors.surfaceMuted,
                        }}
                      >
                        <AppText
                          variant="caption"
                          weight="semiBold"
                          color={expiring ? colors.danger : colors.inkMuted}
                        >
                          {customer.deletedAt ? trashExpiryLabel(customer.deletedAt) : ''}
                        </AppText>
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'row', gap: spacing.sm }}>
                    <Button
                      label="Restore"
                      variant="secondary"
                      loading={restore.isPending && restore.variables === customer.id}
                      disabled={readOnly}
                      onPress={() =>
                        restore.mutate(customer.id, {
                          onSuccess: () =>
                            toast.show({
                              message: `${customer.fullName.split(' ')[0]} restored`,
                              tone: 'success',
                            }),
                          onError: report,
                        })
                      }
                    />
                    <Button
                      label="Delete now"
                      variant="danger"
                      disabled={readOnly}
                      onPress={() => setPending(customer)}
                    />
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </Screen>

      <ConfirmDialog
        visible={pending !== null}
        title={`Delete ${pending?.fullName.split(' ')[0] ?? 'this customer'} permanently?`}
        message="Their measurements and jobs are removed too. This cannot be undone."
        confirmLabel="Delete permanently"
        destructive
        loading={purge.isPending}
        onConfirm={() => {
          const target = pending;
          setPending(null);
          if (!target) return;
          purge.mutate(target.id, {
            onSuccess: () =>
              toast.show({
                message: `${target.fullName.split(' ')[0]} deleted permanently`,
                tone: 'success',
              }),
            onError: report,
          });
        }}
        onCancel={() => setPending(null)}
      />
    </div>
  );
}
