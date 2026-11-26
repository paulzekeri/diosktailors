import { Stack, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { ReadOnlyBanner } from '@/components/ui/ReadOnlyBanner';
import { SkeletonList } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { Wash } from '@/components/ui/Wash';
import { repositoryErrorCopy, toRepositoryError, type Customer } from '@/data';
import { useDeletedCustomers, usePurgeCustomer, useRestoreCustomer } from '@/features/customers/queries';
import { useReadOnly } from '@/features/subscription/queries';
import { formatShortDate } from '@/lib/date';
import { goBack } from '@/lib/navigation';
import { formatPhoneDisplay } from '@/lib/phone';
import { TRASH_RETENTION_DAYS, isExpiring, trashExpiryLabel } from '@/lib/trash';
import { colors, layout, radius, spacing } from '@/theme';

/**
 * Screen 40 — the 30-day recycle bin.
 *
 * Deleting a customer is reversible for 30 days; the countdown is computed by
 * `lib/trash`, the same module the danger zone uses. "Delete now" is the only
 * path to a permanent delete, and it is confirmed.
 */
export default function TrashScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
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
    <View style={styles.page}>
      <Stack.Screen options={{ animation: 'slide_from_right' }} />
      <Wash variant="screen" />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + spacing.md, paddingBottom: spacing.xxl + insets.bottom },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back to settings"
          onPress={() => goBack(router, '/settings')}
          hitSlop={10}
          style={styles.back}
        >
          <AppText variant="label" weight="semiBold" color={colors.primary}>
            ← Settings
          </AppText>
        </Pressable>

        <View style={styles.header}>
          <AppText variant="h1">Recently deleted</AppText>
          <AppText variant="body" color={colors.inkMuted}>
            {`Kept for ${TRASH_RETENTION_DAYS} days with their measurements and jobs, then removed for good.`}
          </AppText>
        </View>

        {readOnly ? (
          <ReadOnlyBanner
            onRenew={() => router.push('/settings/subscription' as never)}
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
          <View style={styles.list}>
            {rows.map((customer) => {
              const expiring = customer.deletedAt ? isExpiring(customer.deletedAt) : false;

              return (
                <Card key={customer.id} style={styles.card} accent={expiring ? 'danger' : undefined}>
                  <View style={styles.row}>
                    <Avatar name={customer.fullName} uri={customer.photoUrl} size="md" />
                    <View style={styles.copy}>
                      <AppText variant="label" numberOfLines={1}>
                        {customer.fullName}
                      </AppText>
                      <AppText variant="caption" color={colors.inkMuted} numberOfLines={1}>
                        {formatPhoneDisplay(customer.phoneE164)}
                        {customer.deletedAt ? ` · deleted ${formatShortDate(customer.deletedAt)}` : ''}
                      </AppText>
                      <View style={styles.badge}>
                        <AppText
                          variant="caption"
                          weight="semiBold"
                          color={expiring ? colors.danger : colors.inkMuted}
                        >
                          {customer.deletedAt ? trashExpiryLabel(customer.deletedAt) : ''}
                        </AppText>
                      </View>
                    </View>
                  </View>

                  <View style={styles.actions}>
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
                  </View>
                </Card>
              );
            })}
          </View>
        )}
      </ScrollView>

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
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.canvas },
  content: { paddingHorizontal: layout.gutter, gap: spacing.lg },
  back: { minHeight: layout.touchTarget, justifyContent: 'center', alignSelf: 'flex-start' },
  header: { gap: spacing.xxs },
  list: { gap: spacing.sm },
  card: { gap: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  copy: { flex: 1, gap: spacing.xxs },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceMuted,
  },
  actions: { flexDirection: 'row', gap: spacing.sm },
});
