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
import { Sheet } from '@/components/ui/Sheet';
import { Skeleton, SkeletonText } from '@/components/ui/Skeleton';
import { StatusPill } from '@/components/ui/StatusPill';
import { useToast } from '@/components/ui/Toast';
import { ChevronRightIcon, MessageCircleIcon, PlusIcon, ShareIcon, WalletIcon } from '@/components/ui/icons';
import { repositoryErrorCopy, toRepositoryError, type FinanceEntry } from '@/data';
import { useAuth } from '@/features/auth/AuthProvider';
import { useLiveCategories } from '@/features/categories/queries';
import { useCustomer, useCustomers } from '@/features/customers/queries';
import type { DueItem } from '@/features/due/engine';
import { FinanceEntrySheet } from '@/features/finance/FinanceEntrySheet';
import { PaymentReceiptSheet } from '@/features/finance/PaymentReceiptSheet';
import { RecordPaymentSheet } from '@/features/finance/RecordPaymentSheet';
import { useFinanceEntries } from '@/features/finance/queries';
import { buildPaymentReceipt, type PaymentReceiptData } from '@/features/finance/receipt';
import { projectPaymentSummary } from '@/features/finance/summary';
import { useCustomerMeasurements } from '@/features/measurements/queries';
import { featureAllowed } from '@/features/plans/entitlements';
import { attachmentCountLabel } from '@/features/projects/attachments';
import { useProject, useSetProjectStatus, useUpdateProject } from '@/features/projects/queries';
import { buildTailorBriefMessage } from '@/features/projects/tailorBrief';
import { useBusiness } from '@/features/settings/queries';
import { useStaffMembers } from '@/features/staff/queries';
import { usePlanKey, useReadOnly } from '@/features/subscription/queries';
import { useSystemConfig } from '@/features/system/queries';
import { WhatsAppSheet } from '@/features/whatsapp/WhatsAppSheet';
import { daysUntil, dueLabel, formatLongDate, formatNaira, formatShortDate } from '@/lib/date';
import { goBack, openExternalUrl } from '@/lib/navigation';
import { formatPhoneDisplay, whatsappUrl } from '@/lib/phone';
import { actionsFor, daysLate, isClosed, isOverdue, pillStatus, type StatusAction } from '@/lib/projectStatus';
import { colors, fontFamily, layout, radius, spacing } from '@/theme';

/**
 * Project detail with the status machine as its primary action.
 */
export function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const toast = useToast();
  const { session } = useAuth();
  const planKey = usePlanKey();
  const sysConfig = useSystemConfig();
  const staffRole = session?.staffRole;
  const isTailorStaff = staffRole === 'tailor';
  const canAssignStaff = featureAllowed('job_assignment', planKey, staffRole, sysConfig.data);
  const canSendReceipts = featureAllowed('payment_receipts', planKey, staffRole, sysConfig.data);

  const project = useProject(id);
  const customer = useCustomer(project.data?.customerId);
  const measureRows = useCustomerMeasurements(project.data?.customerId);
  const categories = useLiveCategories();
  const businessQuery = useBusiness();
  const staffQuery = useStaffMembers(canAssignStaff);
  const activeStaff = (staffQuery.data ?? []).filter((member) => member.active);

  const linkedGarment = (() => {
    const row = project.data?.categoryId
      ? measureRows.data?.find((entry) => entry.categoryId === project.data.categoryId)
      : measureRows.data?.[0];
    if (!row) return null;
    const category = categories.data?.find((entry) => entry.id === row.categoryId);
    if (!category) return null;
    return {
      category,
      row,
      updatedAt: row.updatedAt,
      fields: Object.values(row.data).filter((value) => value !== null && value !== '').length,
    };
  })();

  const setStatus = useSetProjectStatus();
  const updateProject = useUpdateProject(id ?? '');
  const readOnly = useReadOnly();
  const financeEntries = useFinanceEntries();
  const allCustomers = useCustomers('');
  const allProjects = useProject(id);

  const [pending, setPending] = useState<StatusAction | null>(null);
  const [waItem, setWaItem] = useState<DueItem | null>(null);
  const [briefOpen, setBriefOpen] = useState(false);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [deliverOpen, setDeliverOpen] = useState(false);
  const [expenseSheet, setExpenseSheet] = useState<{ open: boolean; editing: FinanceEntry | null }>({
    open: false,
    editing: null,
  });
  const [activeReceipt, setActiveReceipt] = useState<PaymentReceiptData | null>(null);

  const allEntries = financeEntries.data ?? [];
  const paymentSummary = project.data ? projectPaymentSummary(project.data, allEntries) : null;
  const jobPayments = project.data
    ? allEntries
        .filter(
          (entry) => entry.type === 'income' && entry.source === 'job_payment' && entry.projectId === project.data!.id,
        )
        .sort((a, b) => a.entryDate.localeCompare(b.entryDate) || a.createdAt.localeCompare(b.createdAt))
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
                <AppText variant="h1">
                  {project.data.name}
                  {project.data.quantity && project.data.quantity > 1 ? ` × ${project.data.quantity}` : ''}
                </AppText>
                <AppText variant="body" color={colors.inkMuted}>
                  {customer.data?.fullName ?? 'Customer'} · received {formatLongDate(project.data.orderReceivedAt)}
                </AppText>
                {(project.data.quantity && project.data.quantity > 1) || project.data.assignedStaffName ? (
                  <AppText variant="caption" color={colors.inkMuted} tabular>
                    {[
                      project.data.quantity && project.data.quantity > 1
                        ? `Qty: ${project.data.quantity}${
                            !isTailorStaff && project.data.unitPrice
                              ? ` @ ${formatNaira(project.data.unitPrice)} each`
                              : ''
                          }`
                        : null,
                      project.data.assignedStaffName ? `Assigned to ${project.data.assignedStaffName}` : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </AppText>
                ) : null}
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

            {!isTailorStaff && paymentSummary ? (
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
                    <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                      <AppText variant="caption" weight="semiBold" color={colors.inkMuted}>
                        Payments recorded ({jobPayments.length})
                      </AppText>
                      {!canSendReceipts ? (
                        <button
                          type="button"
                          onClick={() => navigate('/settings/subscription')}
                          style={{
                            background: 'none',
                            border: 'none',
                            padding: 0,
                            cursor: 'pointer',
                          }}
                        >
                          <AppText variant="caption" weight="semiBold" color={colors.primary}>
                            Receipts unlock on Premium →
                          </AppText>
                        </button>
                      ) : null}
                    </div>
                    {jobPayments.map((entry, idx) => (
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
                        {canSendReceipts ? (
                          <button
                            type="button"
                            onClick={() => {
                              const paidUpToHere = jobPayments
                                .slice(0, idx + 1)
                                .reduce((sum, item) => sum + item.amount, 0);
                              setActiveReceipt(
                                buildPaymentReceipt({
                                  business: businessQuery.data,
                                  customer: customer.data,
                                  customerName: customer.data?.fullName ?? 'Customer',
                                  customerPhone: customer.data?.whatsappE164 || customer.data?.phoneE164,
                                  project: project.data!,
                                  paymentAmount: entry.amount,
                                  paymentDate: entry.entryDate,
                                  paymentNotes: entry.notes,
                                  paymentIndex: idx + 1,
                                  totalPaidAfterThis: paidUpToHere,
                                  receiptId: entry.id,
                                }),
                              );
                            }}
                            style={{
                              minHeight: 32,
                              paddingLeft: spacing.sm + 2,
                              paddingRight: spacing.sm + 2,
                              borderRadius: radius.sm,
                              border: `1px solid ${colors.primarySoft}`,
                              backgroundColor: colors.primaryTint,
                              cursor: 'pointer',
                              flexShrink: 0,
                            }}
                          >
                            <AppText variant="caption" weight="semiBold" color={colors.primaryDeep}>
                              Receipt
                            </AppText>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              toast.show({
                                message: 'Payment receipts & WhatsApp forwarding unlock on Premium plans.',
                                tone: 'default',
                              });
                              navigate('/settings/subscription');
                            }}
                            style={{
                              minHeight: 30,
                              paddingLeft: spacing.sm,
                              paddingRight: spacing.sm,
                              borderRadius: radius.sm,
                              border: `1px solid ${colors.border}`,
                              backgroundColor: colors.surfaceMuted,
                              cursor: 'pointer',
                              flexShrink: 0,
                            }}
                          >
                            <AppText variant="caption" weight="medium" color={colors.inkMuted}>
                              Receipt · Premium
                            </AppText>
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                ) : canSendReceipts ? (
                  <AppText variant="caption" color={colors.inkSubtle}>
                    Record an advance or full payment to generate &amp; send a WhatsApp receipt.
                  </AppText>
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

            {canAssignStaff && !readOnly ? (
              <Card tone="muted" style={{ gap: spacing.xs }}>
                <AppText variant="caption" color={colors.inkMuted}>
                  Assigned tailor / staff (Premium)
                </AppText>
                <select
                  aria-label="Assign job to staff"
                  value={project.data.assignedStaffId ?? ''}
                  disabled={updateProject.isPending}
                  onChange={(e) => {
                    const staffId = e.target.value;
                    const found = activeStaff.find((m) => m.id === staffId);
                    updateProject.mutate(
                      {
                        assignedStaffId: staffId || undefined,
                        assignedStaffName: staffId ? found?.fullName : undefined,
                      },
                      {
                        onSuccess: () =>
                          toast.show({
                            message: found ? `Job assigned to ${found.fullName}` : 'Staff assignment cleared',
                            tone: 'success',
                          }),
                      },
                    );
                  }}
                  style={{
                    minHeight: layout.touchTarget,
                    borderRadius: radius.sm,
                    border: `1px solid ${colors.borderStrong}`,
                    backgroundColor: colors.surface,
                    color: colors.ink,
                    fontFamily: fontFamily.regular,
                    fontSize: 15,
                    paddingLeft: spacing.sm + 2,
                    paddingRight: spacing.sm + 2,
                  }}
                >
                  <option value="">Unassigned (Studio owner)</option>
                  {activeStaff.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.fullName} ({member.role})
                    </option>
                  ))}
                </select>
              </Card>
            ) : null}

            {!isTailorStaff ? (
              <Button
                label="Share job brief to tailor (WhatsApp)"
                variant="secondary"
                icon={<ShareIcon size={16} color={colors.ink} />}
                onPress={() => setBriefOpen(true)}
              />
            ) : null}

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
          <Sheet
            visible={briefOpen}
            onClose={() => setBriefOpen(false)}
            title="Share job brief to tailor"
            subtitle="Includes measurements, quantity, due date & sewing instructions. Customer phone and charged price are hidden."
            footer={
              (() => {
                const briefText = buildTailorBriefMessage({
                  businessName: businessQuery.data?.businessName,
                  projectName: project.data.name,
                  quantity: project.data.quantity,
                  categoryName: linkedGarment?.category.name,
                  unit: linkedGarment?.row.unit ?? businessQuery.data?.preferredUnit ?? 'inches',
                  fields: linkedGarment?.category.fields ?? [],
                  measurementData: linkedGarment?.row.data,
                  expectedDeliveryAt: project.data.expectedDeliveryAt,
                  description: project.data.description,
                  instructions: project.data.instructions,
                });
                return (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
                    <Button
                      label="Send via WhatsApp"
                      icon={<MessageCircleIcon size={16} color={colors.white} />}
                      onPress={() => {
                        openExternalUrl(`https://wa.me/?text=${encodeURIComponent(briefText)}`);
                        setBriefOpen(false);
                      }}
                    />
                    <Button
                      label="Copy job brief text"
                      variant="secondary"
                      onPress={async () => {
                        try {
                          await navigator.clipboard.writeText(briefText);
                          toast.show({ message: 'Tailor job brief copied', tone: 'success' });
                        } catch {
                          toast.show({ message: 'Select and copy the brief text above', tone: 'default' });
                        }
                      }}
                    />
                  </div>
                );
              })()
            }
          >
            {(() => {
              const briefText = buildTailorBriefMessage({
                businessName: businessQuery.data?.businessName,
                projectName: project.data.name,
                quantity: project.data.quantity,
                categoryName: linkedGarment?.category.name,
                unit: linkedGarment?.row.unit ?? businessQuery.data?.preferredUnit ?? 'inches',
                fields: linkedGarment?.category.fields ?? [],
                measurementData: linkedGarment?.row.data,
                expectedDeliveryAt: project.data.expectedDeliveryAt,
                description: project.data.description,
                instructions: project.data.instructions,
              });
              const staffWithPhones = activeStaff.filter((s) => Boolean(s.phoneNumber));
              return (
                <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.md }}>
                  <pre
                    style={{
                      margin: 0,
                      padding: spacing.md,
                      borderRadius: radius.md,
                      backgroundColor: colors.surfaceMuted,
                      border: `1px solid ${colors.hairline}`,
                      fontFamily: fontFamily.regular,
                      fontSize: 13,
                      lineHeight: '20px',
                      color: colors.ink,
                      whiteSpace: 'pre-wrap',
                    }}
                  >
                    {briefText}
                  </pre>

                  {canAssignStaff && staffWithPhones.length > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
                      <AppText variant="caption" color={colors.inkMuted}>
                        Or send straight to studio staff:
                      </AppText>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: spacing.xs }}>
                        {staffWithPhones.map((member) => {
                          const url = member.phoneNumber ? whatsappUrl(member.phoneNumber, briefText) : null;
                          if (!url) return null;
                          return (
                            <Button
                              key={member.id}
                              label={`WhatsApp ${member.fullName.split(' ')[0]}`}
                              variant="secondary"
                              fullWidth={false}
                              onPress={() => {
                                openExternalUrl(url);
                                setBriefOpen(false);
                              }}
                            />
                          );
                        })}
                      </div>
                    </div>
                  ) : null}
                </div>
              );
            })()}
          </Sheet>

          <RecordPaymentSheet
            visible={paymentOpen}
            onClose={() => setPaymentOpen(false)}
            project={project.data}
            customerName={customer.data?.fullName ?? 'Customer'}
            customerPhone={customer.data?.whatsappE164 || customer.data?.phoneE164}
            paidSoFar={paymentSummary?.paid ?? 0}
            pastPayments={jobPayments}
          />
          <RecordPaymentSheet
            visible={deliverOpen}
            onClose={() => setDeliverOpen(false)}
            project={project.data}
            customerName={customer.data?.fullName ?? 'Customer'}
            customerPhone={customer.data?.whatsappE164 || customer.data?.phoneE164}
            paidSoFar={paymentSummary?.paid ?? 0}
            pastPayments={jobPayments}
            mode="deliver"
          />
          <PaymentReceiptSheet
            visible={activeReceipt !== null}
            receipt={activeReceipt}
            onClose={() => setActiveReceipt(null)}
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
