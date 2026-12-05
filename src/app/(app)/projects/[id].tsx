import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { goBack } from '@/lib/navigation';
import { AppText } from '@/components/ui/AppText';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { ReadOnlyBanner } from '@/components/ui/ReadOnlyBanner';
import { Skeleton, SkeletonText } from '@/components/ui/Skeleton';
import { StatusPill } from '@/components/ui/StatusPill';
import { useToast } from '@/components/ui/Toast';
import { Wash } from '@/components/ui/Wash';
import { repositoryErrorCopy, toRepositoryError } from '@/data';
import { useCustomer } from '@/features/customers/queries';
import type { DueItem } from '@/features/due/engine';
import { useLiveCategories } from '@/features/categories/queries';
import { useCustomerMeasurements } from '@/features/measurements/queries';
import { useProject, useSetProjectStatus } from '@/features/projects/queries';
import { useReadOnly } from '@/features/subscription/queries';
import { WhatsAppSheet } from '@/features/whatsapp/WhatsAppSheet';
import { actionsFor, daysLate, isClosed, isOverdue, pillStatus, type StatusAction } from '@/lib/projectStatus';
import { attachmentCountLabel } from '@/features/projects/attachments';
import { daysUntil, dueLabel, formatLongDate, formatShortDate } from '@/lib/date';
import { formatPhoneDisplay } from '@/lib/phone';
import { colors, layout, radius, spacing } from '@/theme';

/**
 * Screens 26 + 28 (§5): project detail with the status machine as its primary
 * action. Only legal moves are rendered; `Delivered` and `Archive` each need a
 * confirmation that spells out the consequence.
 */
export default function ProjectDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const toast = useToast();

  const project = useProject(id);
  const customer = useCustomer(project.data?.customerId);
  const measureRows = useCustomerMeasurements(project.data?.customerId);
  const categories = useLiveCategories();

  /** The garment this job is for (R2.2) — its numbers are what the job prints. */
  const linkedGarment = (() => {
    const row = project.data?.categoryId
      ? measureRows.data?.find((entry) => entry.categoryId === project.data.categoryId)
      : measureRows.data?.[0];
    if (!row) return null;
    const category = categories.data?.find((entry) => entry.id === row.categoryId);
    if (!category) return null;
    return {
      category,
      updatedAt: row.updatedAt,
      fields: Object.values(row.data).filter((value) => value !== null && value !== '').length,
    };
  })();

  const setStatus = useSetProjectStatus();
  const readOnly = useReadOnly();

  const [pending, setPending] = useState<StatusAction | null>(null);
  const [waItem, setWaItem] = useState<DueItem | null>(null);

  const late = project.data ? isOverdue(project.data) : false;
  const error = project.isError ? repositoryErrorCopy[toRepositoryError(project.error).code] : null;

  function runAction(action: StatusAction) {
    const projectId = project.data?.id;
    if (!projectId) return;
    setPending(null);

    setStatus.mutate(
      { id: projectId, status: action.to },
      {
        onSuccess: () => {
          const delivered = action.to === 'delivered';
          toast.show({
            message: action.toast,
            tone: delivered ? 'success' : 'default',
            actionLabel: delivered ? 'Archive' : undefined,
            onAction: delivered ? () => setPending(actionsFor('delivered')[0]) : undefined,
          });
        },
        onError: (caught) => {
          toast.show({
            message: repositoryErrorCopy[toRepositoryError(caught).code],
            tone: 'danger',
            duration: 6000,
          });
        },
      },
    );
  }

  function tapAction(action: StatusAction) {
    if (action.confirm) setPending(action);
    else runAction(action);
  }

  /** Message the customer with the same template preview used by the Due tab. */
  function openWhatsApp() {
    if (!project.data || !customer.data) return;

    const days = daysUntil(project.data.expectedDeliveryAt);
    setWaItem({
      id: `whatsapp_${project.data.id}`,
      kind: project.data.status === 'completed' ? 'follow_up' : 'delivery',
      customerId: customer.data.id,
      customerName: customer.data.fullName,
      projectId: project.data.id,
      projectName: project.data.name,
      dueOn: project.data.expectedDeliveryAt,
      daysUntil: days,
      group: days < 0 ? 'overdue' : days === 0 ? 'today' : 'week',
      phoneE164: customer.data.whatsappE164 ?? customer.data.phoneE164,
    });
  }

  const actions = project.data ? actionsFor(project.data.status) : [];
  const primary = actions.find((action) => !action.secondary);
  const secondary = actions.filter((action) => action.secondary);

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
        <View style={styles.topBar}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back to projects"
            onPress={() => goBack(router, "/projects")}
            hitSlop={10}
            style={styles.back}
          >
            <AppText variant="label" weight="semiBold" color={colors.primary}>
              ← Projects
            </AppText>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Edit this job"
            onPress={() => router.push(`/projects/${id}/edit` as never)}
            hitSlop={10}
            disabled={readOnly}
            style={[styles.back, readOnly && styles.backDisabled]}
          >
            <AppText variant="label" weight="semiBold" color={colors.primary}>
              Edit
            </AppText>
          </Pressable>
        </View>

        {project.isLoading ? (
          <View style={styles.loading}>
            <Skeleton width="70%" height={28} />
            <SkeletonText lines={2} />
            <Skeleton height={84} />
          </View>
        ) : error || !project.data ? (
          <EmptyState
            tone="error"
            title="Project unavailable"
            description={error ?? repositoryErrorCopy.not_found}
            actionLabel="Try again"
            onAction={() => void project.refetch()}
          />
        ) : (
          <>
            <View style={styles.titleRow}>
              <View style={styles.titleCopy}>
                <AppText variant="h1">{project.data.name}</AppText>
                <AppText variant="body" color={colors.inkMuted}>
                  {customer.data?.fullName ?? 'Customer'} · received {formatLongDate(project.data.orderReceivedAt)}
                </AppText>
              </View>
              <StatusPill status={pillStatus(project.data)} />
            </View>

            <Card style={styles.dateCard} accent={late ? 'danger' : undefined} texture>
              <AppText variant="caption" color={colors.inkMuted}>
                Due date
              </AppText>
              <AppText variant="label" weight="semiBold">
                {formatLongDate(project.data.expectedDeliveryAt)}
              </AppText>
              <AppText variant="caption" color={late ? colors.danger : colors.inkMuted}>
                {isClosed(project.data.status)
                  ? project.data.collectedAt
                    ? `Collected ${formatLongDate(project.data.collectedAt)}`
                    : `Closed ${formatLongDate(project.data.expectedDeliveryAt)}`
                  : late
                    ? `${daysLate(project.data)} ${daysLate(project.data) === 1 ? 'day late' : 'days late'}`
                    : dueLabel(daysUntil(project.data.expectedDeliveryAt))}
              </AppText>
              <AppText variant="caption" color={colors.inkMuted}>
                Received {formatShortDate(project.data.orderReceivedAt)}
                {project.data.proposedStartAt
                  ? ` · Start ${formatShortDate(project.data.proposedStartAt)}`
                  : ' · Start not planned'}
              </AppText>
            </Card>

            {customer.data ? (
              <Card style={styles.customerRow}>
                <Avatar name={customer.data.fullName} uri={customer.data.photoUrl} size="md" />
                <View style={styles.customerCopy}>
                  <AppText variant="label" numberOfLines={1}>
                    {customer.data.fullName}
                  </AppText>
                  <AppText variant="caption" color={colors.inkMuted}>
                    {formatPhoneDisplay(customer.data.phoneE164)}
                  </AppText>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`WhatsApp ${customer.data.fullName}`}
                  onPress={openWhatsApp}
                  style={styles.whatsapp}
                >
                  <AppText variant="caption" weight="semiBold" color={colors.white}>
                    WhatsApp
                  </AppText>
                </Pressable>
              </Card>
            ) : null}

            <Card style={styles.measureCard}>
              <View style={styles.measureCopy}>
                <AppText variant="caption" color={colors.inkMuted}>
                  Measurements
                </AppText>
                <AppText variant="label" weight="semiBold">
                  {linkedGarment
                    ? `${linkedGarment.category.name} · ${linkedGarment.fields} fields · ${formatShortDate(linkedGarment.updatedAt)}`
                    : 'No garment measured yet'}
                </AppText>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Open the customer's measurements"
                onPress={() =>
                  linkedGarment
                    ? router.push(
                        `/customers/${project.data?.customerId}/measurements/new?category=${linkedGarment.category.id}` as never,
                      )
                    : router.push(`/customers/${project.data?.customerId}` as never)
                }
                hitSlop={8}
              >
                <AppText variant="caption" weight="semiBold" color={colors.primary}>
                  {linkedGarment ? 'View' : 'Measure'}
                </AppText>
              </Pressable>
            </Card>

            <Card style={styles.measureCard}>
              <View style={styles.measureCopy}>
                <AppText variant="caption" color={colors.inkMuted}>
                  Attachments
                </AppText>
                <AppText variant="label" weight="semiBold">
                  {attachmentCountLabel(project.data.attachments.length)}
                </AppText>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Open the job's attachments"
                onPress={() => router.push(`/projects/${id}/attachments` as never)}
                hitSlop={8}
              >
                <AppText variant="caption" weight="semiBold" color={colors.primary}>
                  {project.data.attachments.length > 0 ? 'View' : 'Add'}
                </AppText>
              </Pressable>
            </Card>

            {project.data.description ? (
              <Card style={styles.noteCard}>
                <AppText variant="caption" color={colors.inkMuted}>
                  Description
                </AppText>
                <AppText variant="body">{project.data.description}</AppText>
              </Card>
            ) : null}

            {project.data.instructions ? (
              <Card style={styles.noteCard}>
                <AppText variant="caption" color={colors.inkMuted}>
                  Instructions
                </AppText>
                <AppText variant="body">{project.data.instructions}</AppText>
              </Card>
            ) : null}

            {project.data.notes ? (
              <Card style={styles.noteCard} tone="muted">
                <AppText variant="caption" color={colors.inkMuted}>
                  Notes
                </AppText>
                <AppText variant="body">{project.data.notes}</AppText>
              </Card>
            ) : null}

            {project.data.status === 'archived' ? (
              <Card style={styles.noteCard} tone="muted">
                <AppText variant="label">Archived</AppText>
                <AppText variant="caption" color={colors.inkMuted}>
                  Finished and filed. Measurements, photos and history stay attached to the customer.
                </AppText>
              </Card>
            ) : null}

            {readOnly ? (
              <ReadOnlyBanner
                onRenew={() => router.push('/settings/subscription' as never)}
                message="Reading this job is fine. Renew to move it through the status flow."
              />
            ) : actions.length > 0 ? (
              <View style={styles.actions}>
                {primary ? (
                  <Button
                    label={primary.label}
                    variant={primary.destructive ? 'danger' : 'primary'}
                    loading={setStatus.isPending}
                    onPress={() => tapAction(primary)}
                  />
                ) : null}
                {secondary.map((action) => (
                  <Button
                    key={action.label}
                    label={action.label}
                    variant="secondary"
                    disabled={setStatus.isPending}
                    onPress={() => tapAction(action)}
                  />
                ))}
              </View>
            ) : null}
          </>
        )}
      </ScrollView>

      <ConfirmDialog
        visible={pending !== null}
        title={pending?.confirm?.title ?? ''}
        message={pending?.confirm?.message ?? ''}
        confirmLabel={pending?.confirm?.confirmLabel ?? 'Confirm'}
        destructive={pending?.confirm?.destructive}
        loading={setStatus.isPending}
        onCancel={() => setPending(null)}
        onConfirm={() => {
          if (pending) runAction(pending);
        }}
      />

      <WhatsAppSheet item={waItem} onClose={() => setWaItem(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.canvas },
  content: { paddingHorizontal: layout.gutter, gap: spacing.lg },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  back: { minHeight: layout.touchTarget, justifyContent: 'center', alignSelf: 'flex-start' },
  backDisabled: { opacity: 0.4 },
  loading: { gap: spacing.lg },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  titleCopy: { flex: 1, gap: spacing.xxs },
  dateCard: { gap: spacing.xxs },
  customerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  customerCopy: { flex: 1, gap: spacing.xxs },
  whatsapp: {
    minHeight: layout.touchTarget,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    backgroundColor: colors.whatsappDeep,
  },
  measureCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  measureCopy: { flex: 1, gap: spacing.xxs },
  noteCard: { gap: spacing.xxs },
  actions: { gap: spacing.sm, paddingBottom: spacing.lg },
});
