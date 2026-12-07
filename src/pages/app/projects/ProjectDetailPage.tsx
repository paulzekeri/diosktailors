import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import { Screen } from '@/components/layout/Screen';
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
import { ChevronRightIcon, MessageCircleIcon, PlusIcon, WalletIcon } from '@/components/ui/icons';
import { repositoryErrorCopy, toRepositoryError, type FinanceEntry } from '@/data';
import { useLiveCategories } from '@/features/categories/queries';
import { useCustomer, useCustomers } from '@/features/customers/queries';
import type { DueItem } from '@/features/due/engine';
import { FinanceEntrySheet } from '@/features/finance/FinanceEntrySheet';
import { RecordPaymentSheet } from '@/features/finance/RecordPaymentSheet';
import { useFinanceEntries } from '@/features/finance/queries';
import { projectPaymentSummary } from '@/features/finance/summary';
import { useCustomerMeasurements } from '@/features/measurements/queries';
import { attachmentCountLabel } from '@/features/projects/attachments';
import { useProject, useSetProjectStatus } from '@/features/projects/queries';
import { useReadOnly } from '@/features/subscription/queries';
import { WhatsAppSheet } from '@/features/whatsapp/WhatsAppSheet';
import { daysUntil, dueLabel, formatLongDate, formatNaira, formatShortDate } from '@/lib/date';
import { goBack } from '@/lib/navigation';
import { formatPhoneDisplay } from '@/lib/phone';
import { actionsFor, daysLate, isClosed, isOverdue, pillStatus, type StatusAction } from '@/lib/projectStatus';
import { colors, layout, radius, spacing } from '@/theme';

/**
 * Project detail with the status machine as its primary action.
 */
export function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const toast = useToast();

  const project = useProject(id);
  const customer = useCustomer(project.data?.customerId);
  const measureRows = useCustomerMeasurements(project.data?.customerId);
  const categories = useLiveCategories();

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
  const financeEntries = useFinanceEntries();
  const allCustomers = useCustomers('');
  const allProjects = useProject(id);

  const [pending, setPending] = useState<StatusAction | null>(null);
  const [waItem, setWaItem] = useState<DueItem | null>(null);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [deliverOpen, setDeliverOpen] = useState(false);
  const [expenseSheet, setExpenseSheet] = useState<{ open: boolean; editing: FinanceEntry | null }>({
    open: false,
    editing: null,
  });

  const allEntries = financeEntries.data ?? [];
  const paymentSummary = project.data ? projectPaymentSummary(project.data, allEntries) : null;
  const jobPayments = project.data
    ? allEntries.filter(
        (entry) => entry.type === 'income' && entry.source === 'job_payment' && entry.projectId === project.data!.id,
      )
    : [];
  const jobExpenses = project.data
    ? allEntries.filter((entry) => entry.type === 'expense' && entry.projectId === project.data!.id)
    : [];
  const profitTotal = paymentSummary
    ? (paymentSummary.charged > 0 ? paymentSummary.charged : paymentSummary.paid) - paymentSummary.expenses
    : 0;
  const cashNetSoFar = paymentSummary ? paymentSummary.paid - paymentSummary.expenses : 0;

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
    if (action.to === 'delivered') {
      setDeliverOpen(true);
      return;
    }
    if (action.confirm) setPending(action);
    else runAction(action);
  }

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
    <div style={{ position: 'relative', flex: 1, height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <Screen contentStyle={{ paddingTop: spacing.md, gap: spacing.lg }} bottomPadding={spacing.xxl}>
        <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <button
            type="button"
            aria-label="Back to projects"
            onClick={() => goBack(navigate, '/projects')}
            style={{
              minHeight: layout.touchTarget,
              display: 'inline-flex',
              alignItems: 'center',
              background: 'none',
              border: 'none',
              padding: 0,
              cursor: 'pointer',
            }}
          >
            <AppText variant="label" weight="semiBold" color={colors.primary}>
              ← Projects
            </AppText>
          </button>
          <button
            type="button"
            aria-label="Edit this job"
            onClick={() => navigate(`/projects/${id}/edit`)}
            disabled={readOnly}
            style={{
              minHeight: layout.touchTarget,
              display: 'inline-flex',
              alignItems: 'center',
              background: 'none',
              border: 'none',
              padding: 0,
              cursor: readOnly ? 'not-allowed' : 'pointer',
              opacity: readOnly ? 0.4 : 1,
            }}
          >
            <AppText variant="label" weight="semiBold" color={colors.primary}>
              Edit
            </AppText>
          </button>
        </div>

        {project.isLoading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.lg }}>
            <Skeleton width="70%" height={28} />
            <SkeletonText lines={2} />
            <Skeleton height={84} />
          </div>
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
            <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md }}>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: spacing.xxs }}>
                <AppText variant="h1">{project.data.name}</AppText>
                <AppText variant="body" color={colors.inkMuted}>
                  {customer.data?.fullName ?? 'Customer'} · received {formatLongDate(project.data.orderReceivedAt)}
                </AppText>
              </div>
              <StatusPill status={pillStatus(project.data)} />
            </div>

            <Card style={{ gap: spacing.xxs }} accent={late ? 'danger' : undefined} texture>
              <AppText variant="caption" color={colors.inkMuted}>
                Due date
              </AppText>
              <AppText variant="label" weight="semiBold">
                {formatLongDate(project.data.expectedDeliveryAt)}
              </AppText>
              <AppText variant="caption" tabular color={late ? colors.danger : colors.inkMuted}>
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
                  ? project.data.status === 'pending'
                    ? ` · Scheduled start ${formatShortDate(project.data.proposedStartAt)} (${dueLabel(daysUntil(project.data.proposedStartAt)).toLowerCase()})`
                    : ` · Started ${formatShortDate(project.data.proposedStartAt)}`
                  : ' · Start not planned'}
              </AppText>
            </Card>

            {paymentSummary ? (
              <Card
                style={{ gap: spacing.md }}
                accent={paymentSummary.balance > 0 ? 'gold' : undefined}
              >
                <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm }}>
                  <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
                    <WalletIcon size={17} color={colors.primary} />
                    <AppText variant="label" weight="semiBold">
                      Payment & balance
                    </AppText>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                    <button
                      type="button"
                      disabled={readOnly}
                      onClick={() => setExpenseSheet({ open: true, editing: null })}
                      style={{
                        minHeight: 36,
                        paddingLeft: spacing.sm + 2,
                        paddingRight: spacing.sm + 2,
                        borderRadius: radius.full,
                        border: `1px solid ${colors.borderStrong}`,
                        backgroundColor: colors.surface,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        cursor: readOnly ? 'not-allowed' : 'pointer',
                        opacity: readOnly ? 0.5 : 1,
                      }}
                    >
                      <PlusIcon size={13} color={colors.ink} />
                      <AppText variant="caption" weight="semiBold" color={colors.ink}>
                        Expense
                      </AppText>
                    </button>
                    <button
                      type="button"
                      disabled={readOnly}
                      onClick={() => setPaymentOpen(true)}
                      style={{
                        minHeight: 36,
                        paddingLeft: spacing.md,
                        paddingRight: spacing.md,
                        borderRadius: radius.full,
                        border: 'none',
                        backgroundColor: paymentSummary.balance > 0 ? colors.primary : colors.primaryTint,
                        cursor: readOnly ? 'not-allowed' : 'pointer',
                        opacity: readOnly ? 0.5 : 1,
                      }}
                    >
                      <AppText
                        variant="caption"
                        weight="semiBold"
                        color={paymentSummary.balance > 0 ? colors.white : colors.primaryDeep}
                      >
                        {paymentSummary.charged === 0
                          ? 'Set price'
                          : paymentSummary.balance > 0
                            ? 'Record payment'
                            : 'Add payment'}
                      </AppText>
                    </button>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: spacing.sm }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <AppText variant="caption" color={colors.inkMuted}>
                      Charged
                    </AppText>
                    <AppText variant="label" weight="bold" tabular>
                      {paymentSummary.charged > 0 ? formatNaira(paymentSummary.charged) : 'Not set'}
                    </AppText>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <AppText variant="caption" color={colors.inkMuted}>
                      Received
                    </AppText>
                    <AppText variant="label" weight="bold" tabular color={colors.primary}>
                      {formatNaira(paymentSummary.paid)}
                    </AppText>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <AppText variant="caption" color={colors.inkMuted}>
                      {project.data.status === 'delivered' && paymentSummary.balance > 0 ? 'Debtor balance' : 'Balance'}
                    </AppText>
                    <AppText
                      variant="label"
                      weight="bold"
                      tabular
                      color={
                        paymentSummary.charged === 0
                          ? colors.inkMuted
                          : paymentSummary.balance === 0
                            ? colors.success
                            : project.data.status === 'delivered'
                              ? colors.danger
                              : colors.warning
                      }
                    >
                      {paymentSummary.charged === 0
                        ? '—'
                        : paymentSummary.balance === 0
                          ? 'Paid in full'
                          : formatNaira(paymentSummary.balance)}
                    </AppText>
                  </div>
                </div>

                {jobPayments.length > 0 ? (
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: spacing.xs,
                      paddingTop: spacing.sm,
                      borderTop: `1px solid ${colors.hairline}`,
                    }}
                  >
                    {jobPayments.map((entry) => (
                      <div
                        key={entry.id}
                        style={{
                          display: 'flex',
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: spacing.sm,
                        }}
                      >
                        <AppText variant="caption" color={colors.inkMuted} numberOfLines={1} style={{ flex: 1 }}>
                          {formatShortDate(entry.entryDate)} · {entry.title.split(' · ')[0]}
                        </AppText>
                        <AppText variant="caption" weight="semiBold" tabular color={colors.ink}>
                          {formatNaira(entry.amount)}
                        </AppText>
                      </div>
                    ))}
                  </div>
                ) : null}

                {paymentSummary.charged > 0 || paymentSummary.expenses > 0 ? (
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(2, 1fr)',
                      gap: spacing.sm,
                      paddingTop: spacing.sm,
                      borderTop: `1px solid ${colors.hairline}`,
                    }}
                  >
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                      <AppText variant="caption" color={colors.inkMuted}>
                        Job costs
                      </AppText>
                      <AppText variant="label" weight="bold" tabular color={paymentSummary.expenses > 0 ? colors.danger : colors.inkMuted}>
                        {formatNaira(paymentSummary.expenses)}
                      </AppText>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                      <AppText variant="caption" color={colors.inkMuted}>
                        {paymentSummary.balance > 0 && paymentSummary.charged > 0 ? 'Expected profit' : 'Net profit'}
                      </AppText>
                      <AppText
                        variant="label"
                        weight="bold"
                        tabular
                        color={profitTotal >= 0 ? colors.primary : colors.danger}
                      >
                        {profitTotal < 0 ? '-' : ''}
                        {formatNaira(Math.abs(profitTotal))}
                      </AppText>
                      {paymentSummary.balance > 0 && paymentSummary.charged > 0 && paymentSummary.expenses > 0 ? (
                        <AppText variant="caption" color={colors.inkSubtle} tabular>
                          Cash net now: {cashNetSoFar < 0 ? '-' : ''}
                          {formatNaira(Math.abs(cashNetSoFar))}
                        </AppText>
                      ) : null}
                    </div>
                  </div>
                ) : null}

                {jobExpenses.length > 0 ? (
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: spacing.xs,
                      paddingTop: spacing.sm,
                      borderTop: `1px solid ${colors.hairline}`,
                    }}
                  >
                    <AppText variant="caption" weight="semiBold" color={colors.inkMuted}>
                      Expenses on this job ({jobExpenses.length})
                    </AppText>
                    {jobExpenses.map((entry) => (
                      <button
                        key={entry.id}
                        type="button"
                        disabled={readOnly}
                        onClick={() => setExpenseSheet({ open: true, editing: entry })}
                        style={{
                          width: '100%',
                          display: 'flex',
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: spacing.sm,
                          background: 'none',
                          border: 'none',
                          padding: 0,
                          textAlign: 'left',
                          cursor: readOnly ? 'default' : 'pointer',
                        }}
                      >
                        <AppText variant="caption" color={colors.inkMuted} numberOfLines={1} style={{ flex: 1 }}>
                          {formatShortDate(entry.entryDate)} · {entry.title}
                        </AppText>
                        <AppText variant="caption" weight="semiBold" tabular color={colors.danger}>
                          -{formatNaira(entry.amount)}
                        </AppText>
                      </button>
                    ))}
                  </div>
                ) : null}
              </Card>
            ) : null}

            {customer.data ? (
              <Card style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                <button
                  type="button"
                  className="dioks-row-btn"
                  aria-label={`Open ${customer.data.fullName}'s profile`}
                  onClick={() => navigate(`/customers/${customer.data!.id}`)}
                  style={{
                    flex: 1,
                    minWidth: 0,
                    display: 'flex',
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: spacing.md,
                    background: 'none',
                    border: 'none',
                    borderRadius: radius.sm,
                    padding: spacing.xs,
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <Avatar name={customer.data.fullName} uri={customer.data.photoUrl} size="md" />
                  <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: spacing.xxs }}>
                    <AppText variant="label" numberOfLines={1}>
                      {customer.data.fullName}
                    </AppText>
                    <AppText variant="caption" color={colors.inkMuted} tabular numberOfLines={1}>
                      {formatPhoneDisplay(customer.data.phoneE164)}
                    </AppText>
                  </div>
                </button>
                <button
                  type="button"
                  className="dioks-btn"
                  aria-label={`WhatsApp ${customer.data.fullName}`}
                  onClick={openWhatsApp}
                  style={{
                    minHeight: layout.touchTarget,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    paddingLeft: spacing.md,
                    paddingRight: spacing.md,
                    borderRadius: radius.md,
                    backgroundColor: colors.whatsappDeep,
                    border: 'none',
                    cursor: 'pointer',
                    flexShrink: 0,
                  }}
                >
                  <MessageCircleIcon size={16} color={colors.white} />
                  <AppText variant="caption" weight="semiBold" color={colors.white}>
                    WhatsApp
                  </AppText>
                </button>
              </Card>
            ) : null}

            <Card
              style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}
              onPress={() =>
                linkedGarment
                  ? navigate(`/customers/${project.data?.customerId}/measurements/new?category=${linkedGarment.category.id}`)
                  : navigate(`/customers/${project.data?.customerId}`)
              }
              accessibilityLabel="Open the customer's measurements"
            >
              <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: spacing.xxs }}>
                <AppText variant="caption" color={colors.inkMuted}>
                  Measurements
                </AppText>
                <AppText variant="label" weight="semiBold" numberOfLines={1}>
                  {linkedGarment
                    ? `${linkedGarment.category.name} · ${linkedGarment.fields} fields · ${formatShortDate(linkedGarment.updatedAt)}`
                    : 'No garment measured yet'}
                </AppText>
              </div>
              <AppText variant="caption" weight="semiBold" color={colors.primary}>
                {linkedGarment ? 'Open' : 'Measure'}
              </AppText>
              <ChevronRightIcon size={16} color={colors.inkSubtle} />
            </Card>

            <Card
              style={{ flexDirection: 'column', gap: spacing.sm }}
              onPress={() => navigate(`/projects/${id}/attachments`)}
              accessibilityLabel="Open the job's attachments"
            >
              <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: spacing.md, width: '100%' }}>
                <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: spacing.xxs }}>
                  <AppText variant="caption" color={colors.inkMuted}>
                    Attachments
                  </AppText>
                  <AppText variant="label" weight="semiBold">
                    {attachmentCountLabel(project.data.attachments.length)}
                  </AppText>
                </div>
                <AppText variant="caption" weight="semiBold" color={colors.primary}>
                  {project.data.attachments.length > 0 ? 'View' : 'Add'}
                </AppText>
                <ChevronRightIcon size={16} color={colors.inkSubtle} />
              </div>

              {project.data.attachments.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
                  {project.data.attachments.slice(0, 4).map((att) => (
                    <div
                      key={att.id}
                      style={{
                        width: 56,
                        height: 56,
                        borderRadius: radius.sm,
                        overflow: 'hidden',
                        backgroundColor: colors.surfaceMuted,
                        border: `1px solid ${colors.hairline}`,
                        flexShrink: 0,
                      }}
                    >
                      <img
                        src={att.url}
                        alt={att.caption ?? 'Job reference photo'}
                        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                      />
                    </div>
                  ))}
                  {project.data.attachments.length > 4 ? (
                    <div
                      style={{
                        width: 56,
                        height: 56,
                        borderRadius: radius.sm,
                        backgroundColor: colors.surfaceMuted,
                        border: `1px solid ${colors.hairline}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <AppText variant="caption" weight="bold" tabular color={colors.inkMuted}>
                        +{project.data.attachments.length - 4}
                      </AppText>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </Card>

            {project.data.description ? (
              <Card style={{ gap: spacing.xxs }}>
                <AppText variant="caption" color={colors.inkMuted}>
                  Description
                </AppText>
                <AppText variant="body">{project.data.description}</AppText>
              </Card>
            ) : null}

            {project.data.instructions ? (
              <Card style={{ gap: spacing.xxs }}>
                <AppText variant="caption" color={colors.inkMuted}>
                  Instructions
                </AppText>
                <AppText variant="body">{project.data.instructions}</AppText>
              </Card>
            ) : null}

            {project.data.notes ? (
              <Card style={{ gap: spacing.xxs }} tone="muted">
                <AppText variant="caption" color={colors.inkMuted}>
                  Notes
                </AppText>
                <AppText variant="body">{project.data.notes}</AppText>
              </Card>
            ) : null}

            {project.data.status === 'archived' ? (
              <Card style={{ gap: spacing.xxs }} tone="muted">
                <AppText variant="label">Archived</AppText>
                <AppText variant="caption" color={colors.inkMuted}>
                  Finished and filed. Measurements, photos and history stay attached to the customer.
                </AppText>
              </Card>
            ) : null}

            {readOnly ? (
              <ReadOnlyBanner
                onRenew={() => navigate('/settings/subscription')}
                message="Reading this job is fine. Renew to move it through the status flow."
              />
            ) : actions.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm, paddingBottom: spacing.lg }}>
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
              </div>
            ) : null}
          </>
        )}
      </Screen>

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

      {project.data ? (
        <>
          <RecordPaymentSheet
            visible={paymentOpen}
            onClose={() => setPaymentOpen(false)}
            project={project.data}
            customerName={customer.data?.fullName ?? 'Customer'}
            paidSoFar={paymentSummary?.paid ?? 0}
            pastPayments={jobPayments}
          />
          <RecordPaymentSheet
            visible={deliverOpen}
            onClose={() => setDeliverOpen(false)}
            project={project.data}
            customerName={customer.data?.fullName ?? 'Customer'}
            paidSoFar={paymentSummary?.paid ?? 0}
            pastPayments={jobPayments}
            mode="deliver"
          />
          <FinanceEntrySheet
            visible={expenseSheet.open}
            onClose={() => setExpenseSheet({ open: false, editing: null })}
            initialType="expense"
            initialSource="materials"
            initialProjectId={project.data.id}
            editing={expenseSheet.editing}
            projects={allProjects.data ? [allProjects.data] : [project.data]}
            customers={allCustomers.data ?? (customer.data ? [customer.data] : [])}
            entries={allEntries}
          />
        </>
      ) : null}
    </div>
  );
}
