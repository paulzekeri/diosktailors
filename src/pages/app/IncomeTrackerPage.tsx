import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ReadOnlyBanner } from '@/components/ui/ReadOnlyBanner';
import { SegmentedTabs } from '@/components/ui/SegmentedTabs';
import { Sheet } from '@/components/ui/Sheet';
import { Skeleton, SkeletonList } from '@/components/ui/Skeleton';
import { UpgradePromptCard } from '@/components/ui/UpgradePromptCard';
import {
  ChevronRightIcon,
  DownloadIcon,
  PlusIcon,
  ShoppingBagIcon,
  TrendingDownIcon,
  TrendingUpIcon,
  WalletIcon,
} from '@/components/ui/icons';
import {
  repositoryErrorCopy,
  toRepositoryError,
  type FinanceEntry,
  type FinanceEntryType,
  type FinanceSource,
} from '@/data';
import { useAuth } from '@/features/auth/AuthProvider';
import { useCustomers } from '@/features/customers/queries';
import { ExportStatementSheet } from '@/features/finance/ExportStatementSheet';
import { FinanceEntrySheet } from '@/features/finance/FinanceEntrySheet';
import { PaymentReceiptSheet } from '@/features/finance/PaymentReceiptSheet';
import { RecordPaymentSheet } from '@/features/finance/RecordPaymentSheet';
import { useFinanceEntries } from '@/features/finance/queries';
import { buildPaymentReceipt, type PaymentReceiptData } from '@/features/finance/receipt';
import {
  collectReceivables,
  currentMonthKey,
  FINANCE_SOURCE_META,
  formatMonthHeading,
  groupEntriesByDay,
  shiftMonthKey,
  summarizeMonthFinance,
  type ProjectReceivable,
} from '@/features/finance/summary';
import { featureAllowed, staffRoleCanAccessFeature } from '@/features/plans/entitlements';
import { useProjects } from '@/features/projects/queries';
import { useBusiness } from '@/features/settings/queries';
import { usePlanKey, useReadOnly } from '@/features/subscription/queries';
import { useSystemConfig } from '@/features/system/queries';
import { formatNaira, todayISO } from '@/lib/date';
import { goBack } from '@/lib/navigation';
import { colors, layout, radius, spacing } from '@/theme';

type TabKey = 'all' | 'income' | 'expenses';

export function IncomeTrackerPage() {
  const navigate = useNavigate();
  const { session } = useAuth();
  const planKey = usePlanKey();
  const sysConfig = useSystemConfig();
  const readOnly = useReadOnly();
  const staffRole = session?.staffRole;

  const entriesQuery = useFinanceEntries();
  const projectsQuery = useProjects('all');
  const customersQuery = useCustomers('');
  const businessQuery = useBusiness();

  const thisMonth = currentMonthKey();
  const [monthKey, setMonthKey] = useState<string>(thisMonth);
  const [showAllTime, setShowAllTime] = useState(false);
  const [tab, setTab] = useState<TabKey>('all');

  const [entrySheet, setEntrySheet] = useState<{
    open: boolean;
    type: FinanceEntryType;
    source?: FinanceSource;
    editing: FinanceEntry | null;
  }>({ open: false, type: 'expense', editing: null });

  const [balancesSheetOpen, setBalancesSheetOpen] = useState(false);
  const [exportSheetOpen, setExportSheetOpen] = useState(false);
  const [activeReceipt, setActiveReceipt] = useState<PaymentReceiptData | null>(null);
  const [collecting, setCollecting] = useState<{
    item: ProjectReceivable;
    mode: 'payment' | 'deliver';
  } | null>(null);
  const canSendReceipts = featureAllowed('payment_receipts', planKey, staffRole, sysConfig.data);

  const entries = entriesQuery.data ?? [];
  const projects = projectsQuery.data ?? [];
  const customers = customersQuery.data ?? [];

  const activeScope = showAllTime ? 'all' : monthKey;
  const scopedEntries = useMemo(
    () => (activeScope === 'all' ? entries : entries.filter((e) => e.entryDate.startsWith(activeScope))),
    [entries, activeScope],
  );

  const summary = useMemo(() => summarizeMonthFinance(entries, activeScope), [entries, activeScope]);
  const receivables = useMemo(
    () => collectReceivables(projects, customers, entries),
    [projects, customers, entries],
  );

  const visibleEntries = useMemo(() => {
    if (tab === 'income') return scopedEntries.filter((e) => e.type === 'income');
    if (tab === 'expenses') return scopedEntries.filter((e) => e.type === 'expense');
    return scopedEntries;
  }, [scopedEntries, tab]);

  const dayGroups = useMemo(() => groupEntriesByDay(visibleEntries), [visibleEntries]);
  const customerNames = useMemo(() => new Map(customers.map((c) => [c.id, c.fullName])), [customers]);

  const defaultEntryDate = useMemo(() => {
    if (showAllTime || monthKey === thisMonth) return todayISO();
    return `${monthKey}-15`;
  }, [showAllTime, monthKey, thisMonth]);

  function openAdd(type: FinanceEntryType, source?: FinanceSource) {
    setEntrySheet({ open: true, type, source, editing: null });
  }

  function openEdit(entry: FinanceEntry) {
    if (readOnly) return;
    setEntrySheet({ open: true, type: entry.type, source: entry.source, editing: entry });
  }

  function openReceiptForEntry(entry: FinanceEntry) {
    const linkedProject = entry.projectId ? projects.find((p) => p.id === entry.projectId) : undefined;
    const customerId = entry.customerId ?? linkedProject?.customerId;
    const linkedCustomer = customerId ? customers.find((c) => c.id === customerId) : undefined;

    let paymentIndex = 1;
    let totalPaidAfterThis = entry.amount;
    if (linkedProject) {
      const chronological = entries
        .filter(
          (item) =>
            item.type === 'income' &&
            item.source === 'job_payment' &&
            item.projectId === linkedProject.id,
        )
        .sort((a, b) => a.entryDate.localeCompare(b.entryDate) || a.createdAt.localeCompare(b.createdAt));
      const idx = chronological.findIndex((item) => item.id === entry.id);
      if (idx >= 0) {
        paymentIndex = idx + 1;
        totalPaidAfterThis = chronological.slice(0, idx + 1).reduce((sum, item) => sum + item.amount, 0);
      }
    }

    setActiveReceipt(
      buildPaymentReceipt({
        business: businessQuery.data,
        customer: linkedCustomer,
        customerName: linkedCustomer?.fullName ?? 'Customer',
        customerPhone: linkedCustomer?.whatsappE164 || linkedCustomer?.phoneE164,
        project: linkedProject ?? {
          id: entry.id,
          name: entry.title,
          quantity: 1,
          amountCharged: entry.amount,
          expectedDeliveryAt: entry.entryDate,
        },
        paymentAmount: entry.amount,
        paymentDate: entry.entryDate,
        paymentNotes: entry.notes,
        paymentIndex,
        totalPaidAfterThis,
        receiptId: entry.id,
      }),
    );
  }

  const scopeTitle = showAllTime ? 'All time' : formatMonthHeading(monthKey);
  const netPrefix = summary.netProfit > 0 ? '+' : summary.netProfit < 0 ? '-' : '';
  const netAbs = Math.abs(summary.netProfit);
  const netColor =
    summary.verdict === 'profit' ? colors.primary : summary.verdict === 'loss' ? colors.danger : colors.ink;
  const verdictLabel =
    summary.verdict === 'profit' ? 'Net profit' : summary.verdict === 'loss' ? 'Net loss' : 'Break even';

  const error = entriesQuery.isError ? repositoryErrorCopy[toRepositoryError(entriesQuery.error).code] : null;

  if (!staffRoleCanAccessFeature('income_tracker', staffRole)) {
    return (
      <UpgradePromptCard
        roleRestricted
        title="Studio cashbook is restricted"
        description="Your staff role focuses on measurements, production, and due dates. Contact the studio owner for financial totals."
        backTo="/home"
      />
    );
  }

  if (!featureAllowed('income_tracker', planKey, staffRole, sysConfig.data)) {
    return (
      <UpgradePromptCard
        requiredPlan="standard"
        title="Studio Income Tracker unlocks on Standard"
        description="See your monthly profit & loss cashbook, studio overhead expenses, and exportable PDF/CSV financial statements on Standard or Premium."
        extraNote="On Basic, you can still record amount charged, customer payments, outside sewing/weaving expenses, and profit inside each individual Job."
        backTo="/home"
      />
    );
  }

  return (
    <div style={{ position: 'relative', flex: 1, height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <Screen contentStyle={{ paddingTop: spacing.md, gap: spacing.lg }} bottomPadding={spacing.xxl}>
        {/* Header bar */}
        <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm }}>
          <button
            type="button"
            aria-label="Go back"
            onClick={() => goBack(navigate, '/home')}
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
              ← Back
            </AppText>
          </button>

          <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
            <Button
              label="Export PDF"
              variant="secondary"
              fullWidth={false}
              icon={<DownloadIcon size={15} color={colors.ink} />}
              onPress={() => setExportSheetOpen(true)}
              style={{
                minHeight: 40,
                paddingLeft: spacing.sm + 4,
                paddingRight: spacing.sm + 4,
                whiteSpace: 'nowrap',
              }}
            />
            {!readOnly ? (
              <Button
                label="Record"
                fullWidth={false}
                icon={<PlusIcon size={16} color={colors.white} />}
                onPress={() => openAdd(tab === 'income' ? 'income' : 'expense')}
                style={{
                  minHeight: 40,
                  paddingLeft: spacing.md + 4,
                  paddingRight: spacing.md + 4,
                  whiteSpace: 'nowrap',
                }}
              />
            ) : null}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xxs }}>
          <AppText variant="h1">Daily cash book</AppText>
          <AppText variant="body" color={colors.inkMuted}>
            Daily cashbook, job balances & monthly profit or loss.
          </AppText>
        </div>

        {readOnly ? (
          <ReadOnlyBanner
            onRenew={() => navigate('/settings/subscription')}
            message="Your financial records stay readable. Renew to log new income or expenses."
          />
        ) : null}

        {/* Month switcher */}
        <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.xs }}>
          <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
            <button
              type="button"
              aria-label="Previous month"
              onClick={() => {
                setShowAllTime(false);
                setMonthKey((prev) => shiftMonthKey(prev, -1));
              }}
              style={{
                minWidth: 40,
                minHeight: 38,
                borderRadius: radius.sm,
                border: `1px solid ${colors.border}`,
                backgroundColor: colors.surface,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <AppText variant="label" weight="semiBold">
                ‹
              </AppText>
            </button>

            <div style={{ paddingLeft: spacing.sm, paddingRight: spacing.sm }}>
              <AppText variant="label" weight="bold">
                {scopeTitle}
              </AppText>
            </div>

            <button
              type="button"
              aria-label="Next month"
              disabled={!showAllTime && monthKey >= thisMonth}
              onClick={() => {
                setShowAllTime(false);
                setMonthKey((prev) => shiftMonthKey(prev, 1));
              }}
              style={{
                minWidth: 40,
                minHeight: 38,
                borderRadius: radius.sm,
                border: `1px solid ${colors.border}`,
                backgroundColor: colors.surface,
                cursor: !showAllTime && monthKey >= thisMonth ? 'not-allowed' : 'pointer',
                opacity: !showAllTime && monthKey >= thisMonth ? 0.4 : 1,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <AppText variant="label" weight="semiBold">
                ›
              </AppText>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              if (showAllTime) {
                setShowAllTime(false);
                setMonthKey(thisMonth);
              } else {
                setShowAllTime(true);
              }
            }}
            style={{
              minHeight: 36,
              paddingLeft: spacing.md,
              paddingRight: spacing.md,
              borderRadius: radius.full,
              border: `1px solid ${showAllTime ? colors.primary : colors.border}`,
              backgroundColor: showAllTime ? colors.primaryTint : colors.surface,
              cursor: 'pointer',
            }}
          >
            <AppText
              variant="caption"
              weight="semiBold"
              color={showAllTime ? colors.primaryDeep : colors.inkMuted}
            >
              {showAllTime ? 'This month' : 'All time'}
            </AppText>
          </button>
        </div>

        {entriesQuery.isLoading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.md }}>
            <Skeleton height={152} />
            <SkeletonList rows={4} />
          </div>
        ) : error ? (
          <EmptyState
            tone="error"
            icon={<WalletIcon size={26} color={colors.danger} />}
            title="Could not load cashbook"
            description={error}
            actionLabel="Try again"
            onAction={() => void entriesQuery.refetch()}
          />
        ) : (
          <>
            {/* Monthly Profit & Loss Summary Card */}
            <Card
              texture
              accent={summary.verdict === 'profit' ? 'primary' : summary.verdict === 'loss' ? 'danger' : undefined}
              style={{ gap: spacing.md }}
            >
              <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <AppText variant="caption" color={colors.inkMuted}>
                    {scopeTitle} · {verdictLabel}
                  </AppText>
                  <AppText variant="display" weight="bold" tabular color={netColor}>
                    {netPrefix}
                    {formatNaira(netAbs)}
                  </AppText>
                </div>
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: radius.full,
                    backgroundColor:
                      summary.verdict === 'loss' ? colors.dangerSoft : colors.primaryTint,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  {summary.verdict === 'loss' ? (
                    <TrendingDownIcon size={22} color={colors.danger} />
                  ) : (
                    <TrendingUpIcon size={22} color={colors.primary} />
                  )}
                </div>
              </div>

              <AppText variant="caption" color={colors.inkMuted}>
                {summary.entryCount === 0
                  ? 'No income or expenses recorded in this period yet.'
                  : summary.verdict === 'profit'
                    ? `Profitable period · you are ahead by ${formatNaira(netAbs)} after expenses.`
                    : summary.verdict === 'loss'
                      ? `Loss of ${formatNaira(netAbs)} · expenses exceeded income in this period.`
                      : 'Income and expenses match exactly for this period.'}
              </AppText>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(2, 1fr)',
                  gap: spacing.md,
                  paddingTop: spacing.md,
                  borderTop: `1px solid ${colors.hairline}`,
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <AppText variant="caption" color={colors.inkMuted}>
                    Money in (Income)
                  </AppText>
                  <AppText variant="h3" weight="bold" tabular color={colors.primary}>
                    {formatNaira(summary.totalIncome)}
                  </AppText>
                  <AppText variant="caption" color={colors.inkSubtle}>
                    Jobs {formatNaira(summary.jobIncome)}
                    {summary.itemSalesIncome + summary.otherIncome > 0
                      ? ` · Other ${formatNaira(summary.itemSalesIncome + summary.otherIncome)}`
                      : ''}
                  </AppText>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <AppText variant="caption" color={colors.inkMuted}>
                    Money out (Spent)
                  </AppText>
                  <AppText variant="h3" weight="bold" tabular color={colors.danger}>
                    {formatNaira(summary.totalExpenses)}
                  </AppText>
                  <AppText variant="caption" color={colors.inkSubtle}>
                    {scopedEntries.filter((e) => e.type === 'expense').length}{' '}
                    {scopedEntries.filter((e) => e.type === 'expense').length === 1 ? 'expense' : 'expenses'} logged
                  </AppText>
                </div>
              </div>
            </Card>

            {/* Unpaid customer balances & debtors banner */}
            {receivables.totalReceivable > 0 ? (
              <Card
                accent={receivables.debtors.length > 0 ? 'danger' : 'gold'}
                onPress={() => setBalancesSheetOpen(true)}
                accessibilityLabel={`${receivables.items.length} jobs have unpaid balances totaling ${formatNaira(receivables.totalReceivable)}`}
                style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md }}
              >
                <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <AppText variant="label" weight="semiBold">
                    {receivables.debtors.length > 0 ? 'Debtors & customer balances' : 'Customer balances owing'}
                  </AppText>
                  <AppText variant="caption" color={colors.inkMuted}>
                    {receivables.debtors.length > 0
                      ? `${receivables.debtors.length} ${receivables.debtors.length === 1 ? 'debtor' : 'debtors'} (delivered · ${formatNaira(receivables.totalDebtorBalance)})`
                      : `${receivables.items.length} ${receivables.items.length === 1 ? 'job' : 'jobs'} waiting for balance payment`}
                    {receivables.debtors.length > 0 && receivables.items.length > receivables.debtors.length
                      ? ` · ${receivables.items.length - receivables.debtors.length} in progress`
                      : ''}
                  </AppText>
                </div>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: spacing.xs, flexShrink: 0 }}>
                  <AppText
                    variant="label"
                    weight="bold"
                    tabular
                    color={receivables.debtors.length > 0 ? colors.danger : colors.warning}
                  >
                    {formatNaira(receivables.totalReceivable)}
                  </AppText>
                  <ChevronRightIcon size={16} color={colors.inkSubtle} />
                </div>
              </Card>
            ) : null}

            <SegmentedTabs<TabKey>
              accessibilityLabel="Cashbook filter"
              value={tab}
              onChange={setTab}
              options={[
                { value: 'all', label: 'All', count: scopedEntries.length },
                {
                  value: 'income',
                  label: 'Income',
                  count: scopedEntries.filter((e) => e.type === 'income').length,
                },
                {
                  value: 'expenses',
                  label: 'Expenses',
                  count: scopedEntries.filter((e) => e.type === 'expense').length,
                },
              ]}
            />

            {/* Expenses tab: Single Add expense CTA + Other income card */}
            {tab === 'expenses' && !readOnly ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
                <Button
                  label="Add expense"
                  icon={<PlusIcon size={15} color={colors.white} />}
                  onPress={() => openAdd('expense', 'general')}
                />

                <Card
                  tone="brand"
                  style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}
                >
                  <div
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: radius.full,
                      backgroundColor: colors.surface,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <ShoppingBagIcon size={18} color={colors.primary} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <AppText variant="label" weight="semiBold">
                      Sold lining, thread, or buttons?
                    </AppText>
                    <AppText variant="caption" color={colors.inkMuted}>
                      Type what you sold and the amount — adds to income.
                    </AppText>
                  </div>
                  <button
                    type="button"
                    onClick={() => openAdd('income', 'other_income')}
                    style={{
                      minHeight: 38,
                      paddingLeft: spacing.md,
                      paddingRight: spacing.md,
                      borderRadius: radius.full,
                      border: 'none',
                      backgroundColor: colors.primary,
                      cursor: 'pointer',
                      flexShrink: 0,
                    }}
                  >
                    <AppText variant="caption" weight="semiBold" color={colors.white}>
                      + Other income
                    </AppText>
                  </button>
                </Card>
              </div>
            ) : null}

            {/* Income tab: Quick log + Awaiting customer balance cards */}
            {tab === 'income' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
                {!readOnly ? (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: spacing.sm }}>
                    <Button
                      label="Log job payment"
                      icon={<PlusIcon size={15} color={colors.white} />}
                      onPress={() => openAdd('income', 'job_payment')}
                    />
                    <Button
                      label="Other income"
                      variant="secondary"
                      onPress={() => openAdd('income', 'other_income')}
                    />
                  </div>
                ) : null}

                {receivables.items.length > 0 ? (
                  <Card style={{ gap: spacing.sm }}>
                    <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm }}>
                      <AppText variant="label" weight="semiBold">
                        {receivables.debtors.length > 0 ? 'Debtors & pending balances' : 'Pending customer balances'}
                      </AppText>
                      <button
                        type="button"
                        onClick={() => setBalancesSheetOpen(true)}
                        style={{
                          background: 'none',
                          border: 'none',
                          padding: 0,
                          cursor: 'pointer',
                        }}
                      >
                        <AppText variant="caption" weight="bold" tabular color={colors.primary}>
                          View all ({receivables.items.length})
                        </AppText>
                      </button>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
                      {receivables.items.slice(0, 5).map((item) => (
                        <div
                          key={item.project.id}
                          style={{
                            display: 'flex',
                            flexDirection: 'row',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: spacing.sm,
                            paddingTop: spacing.xs,
                            paddingBottom: spacing.xs,
                            borderTop: `1px solid ${colors.hairline}`,
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => navigate(`/projects/${item.project.id}`)}
                            style={{
                              flex: 1,
                              minWidth: 0,
                              display: 'flex',
                              flexDirection: 'column',
                              gap: 1,
                              background: 'none',
                              border: 'none',
                              padding: 0,
                              cursor: 'pointer',
                              textAlign: 'left',
                            }}
                          >
                            <AppText variant="label" numberOfLines={1}>
                              {item.project.name}
                            </AppText>
                            <AppText variant="caption" color={colors.inkMuted} tabular numberOfLines={1}>
                              {item.customerName}
                              {item.isDebtor ? ' · Debtor (delivered)' : item.project.status === 'completed' ? ' · Ready' : ''}
                              {` · Paid ${formatNaira(item.paid)} / ${formatNaira(item.charged)}`}
                            </AppText>
                          </button>
                          <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                            {item.project.status === 'completed' && !readOnly ? (
                              <button
                                type="button"
                                onClick={() => setCollecting({ item, mode: 'deliver' })}
                                style={{
                                  minHeight: 36,
                                  paddingLeft: spacing.sm,
                                  paddingRight: spacing.sm,
                                  borderRadius: radius.sm,
                                  border: `1px solid ${colors.borderStrong}`,
                                  backgroundColor: colors.surface,
                                  cursor: 'pointer',
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                <AppText variant="caption" weight="semiBold" color={colors.ink}>
                                  Deliver
                                </AppText>
                              </button>
                            ) : null}
                            <button
                              type="button"
                              disabled={readOnly}
                              onClick={() => setCollecting({ item, mode: 'payment' })}
                              style={{
                                minHeight: 36,
                                paddingLeft: spacing.sm + 2,
                                paddingRight: spacing.sm + 2,
                                borderRadius: radius.sm,
                                border: 'none',
                                backgroundColor: item.isDebtor ? colors.dangerSoft : colors.primaryTint,
                                cursor: readOnly ? 'not-allowed' : 'pointer',
                                opacity: readOnly ? 0.5 : 1,
                                whiteSpace: 'nowrap',
                              }}
                            >
                              <AppText
                                variant="caption"
                                weight="semiBold"
                                tabular
                                color={item.isDebtor ? colors.danger : colors.primaryDeep}
                              >
                                Settle {formatNaira(item.balance)}
                              </AppText>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </Card>
                ) : null}
              </div>
            ) : null}

            {/* Daily Cashbook List */}
            {dayGroups.length === 0 ? (
              <EmptyState
                icon={<WalletIcon size={26} color={colors.primary} />}
                title={
                  tab === 'income'
                    ? 'No income logged here'
                    : tab === 'expenses'
                      ? 'No expenses logged here'
                      : `Nothing recorded in ${scopeTitle}`
                }
                description={
                  tab === 'expenses'
                    ? 'Record lining, threads, buttons, outside weaving, or workshop running costs.'
                    : 'Record customer job payments, sold threads or buttons, or daily studio expenses.'
                }
                actionLabel={readOnly ? undefined : tab === 'income' ? 'Log income' : 'Record entry'}
                onAction={readOnly ? undefined : () => openAdd(tab === 'income' ? 'income' : 'expense')}
              />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.md }}>
                {dayGroups.map((group) => (
                  <div key={group.date} style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        paddingLeft: 2,
                        paddingRight: 2,
                      }}
                    >
                      <AppText variant="caption" weight="semiBold" color={colors.inkMuted}>
                        {group.label}
                      </AppText>
                      <AppText
                        variant="caption"
                        weight="semiBold"
                        tabular
                        color={group.net >= 0 ? colors.primary : colors.danger}
                      >
                        {group.net > 0 ? `+${formatNaira(group.net)}` : group.net < 0 ? `-${formatNaira(Math.abs(group.net))}` : formatNaira(0)}
                      </AppText>
                    </div>

                    <Card style={{ paddingTop: 0, paddingBottom: 0, paddingLeft: 0, paddingRight: 0, gap: 0 }}>
                      {group.entries.map((entry, index) => {
                        const meta = FINANCE_SOURCE_META[entry.source];
                        const isIncome = entry.type === 'income';
                        const custName = entry.customerId ? customerNames.get(entry.customerId) : undefined;
                        return (
                          <div
                            key={entry.id}
                            style={{
                              width: '100%',
                              minHeight: 62,
                              display: 'flex',
                              flexDirection: 'row',
                              alignItems: 'center',
                              gap: spacing.sm,
                              paddingRight: spacing.md,
                              borderBottom:
                                index === group.entries.length - 1 ? 'none' : `1px solid ${colors.hairline}`,
                            }}
                          >
                            <button
                              type="button"
                              className={readOnly ? undefined : 'dioks-row-btn'}
                              disabled={readOnly}
                              onClick={() => openEdit(entry)}
                              style={{
                                flex: 1,
                                minWidth: 0,
                                minHeight: 62,
                                display: 'flex',
                                flexDirection: 'row',
                                alignItems: 'center',
                                gap: spacing.md,
                                padding: `${spacing.sm + 2}px 0 ${spacing.sm + 2}px ${spacing.md}px`,
                                background: 'none',
                                border: 'none',
                                cursor: readOnly ? 'default' : 'pointer',
                                textAlign: 'left',
                              }}
                            >
                              <div
                                style={{
                                  width: 34,
                                  height: 34,
                                  borderRadius: radius.full,
                                  backgroundColor: isIncome ? colors.primaryTint : colors.dangerSoft,
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  flexShrink: 0,
                                }}
                              >
                                {isIncome ? (
                                  <TrendingUpIcon size={16} color={colors.primary} />
                                ) : (
                                  <TrendingDownIcon size={16} color={colors.danger} />
                                )}
                              </div>

                              <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                                <AppText variant="label" numberOfLines={1}>
                                  {entry.title}
                                </AppText>
                                <AppText variant="caption" color={colors.inkMuted} numberOfLines={1}>
                                  {meta.shortLabel}
                                  {custName ? ` · ${custName}` : ''}
                                  {entry.notes ? ` · ${entry.notes}` : ''}
                                </AppText>
                              </div>

                              <AppText
                                variant="label"
                                weight="bold"
                                tabular
                                color={isIncome ? colors.primary : colors.danger}
                                style={{ flexShrink: 0 }}
                              >
                                {isIncome ? '+' : '-'}
                                {formatNaira(entry.amount)}
                              </AppText>
                            </button>

                            {isIncome && canSendReceipts ? (
                              <button
                                type="button"
                                onClick={() => openReceiptForEntry(entry)}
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
                            ) : null}
                          </div>
                        );
                      })}
                    </Card>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </Screen>

      <FinanceEntrySheet
        visible={entrySheet.open}
        onClose={() => setEntrySheet((prev) => ({ ...prev, open: false, editing: null }))}
        initialType={entrySheet.type}
        initialSource={entrySheet.source}
        initialDate={defaultEntryDate}
        editing={entrySheet.editing}
        projects={projects}
        customers={customers}
        entries={entries}
      />

      {/* All unpaid customer balances & debtors sheet */}
      <Sheet
        visible={balancesSheetOpen}
        onClose={() => setBalancesSheetOpen(false)}
        title="Debtors & customer balances"
        subtitle={`Total unpaid across jobs: ${formatNaira(receivables.totalReceivable)}${
          receivables.debtors.length > 0
            ? ` · ${receivables.debtors.length} ${receivables.debtors.length === 1 ? 'debtor' : 'debtors'} (delivered)`
            : ''
        }`}
        footer={
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: spacing.sm }}>
            <Button
              label="Group by person"
              variant="secondary"
              onPress={() => {
                setBalancesSheetOpen(false);
                navigate('/debtors');
              }}
            />
            <Button label="Close" variant="secondary" onPress={() => setBalancesSheetOpen(false)} />
          </div>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
          {receivables.items.map((item) => (
            <div
              key={item.project.id}
              style={{
                padding: spacing.md,
                borderRadius: radius.md,
                backgroundColor: item.isDebtor ? colors.dangerSoft : colors.surfaceMuted,
                border: `1px solid ${item.isDebtor ? colors.danger : colors.hairline}`,
                display: 'flex',
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: spacing.sm,
              }}
            >
              <button
                type="button"
                onClick={() => {
                  setBalancesSheetOpen(false);
                  navigate(`/projects/${item.project.id}`);
                }}
                style={{
                  flex: 1,
                  minWidth: 0,
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  textAlign: 'left',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 2,
                }}
              >
                <AppText variant="label" numberOfLines={1}>
                  {item.project.name}
                </AppText>
                <AppText variant="caption" color={item.isDebtor ? colors.danger : colors.inkMuted} tabular>
                  {item.customerName}
                  {item.isDebtor ? ' · Debtor (delivered)' : item.project.status === 'completed' ? ' · Ready for delivery' : ''}
                </AppText>
                <AppText variant="caption" color={colors.inkMuted} tabular>
                  Paid {formatNaira(item.paid)} / {formatNaira(item.charged)}
                </AppText>
              </button>

              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6, flexShrink: 0 }}>
                <button
                  type="button"
                  disabled={readOnly}
                  onClick={() => {
                    setBalancesSheetOpen(false);
                    setCollecting({ item, mode: 'payment' });
                  }}
                  style={{
                    minHeight: 36,
                    paddingLeft: spacing.md,
                    paddingRight: spacing.md,
                    borderRadius: radius.sm,
                    border: 'none',
                    backgroundColor: item.isDebtor ? colors.danger : colors.primary,
                    cursor: readOnly ? 'not-allowed' : 'pointer',
                    opacity: readOnly ? 0.5 : 1,
                    whiteSpace: 'nowrap',
                  }}
                >
                  <AppText variant="caption" weight="semiBold" tabular color={colors.white}>
                    Settle {formatNaira(item.balance)}
                  </AppText>
                </button>
                {item.project.status === 'completed' && !readOnly ? (
                  <button
                    type="button"
                    onClick={() => {
                      setBalancesSheetOpen(false);
                      setCollecting({ item, mode: 'deliver' });
                    }}
                    style={{
                      minHeight: 32,
                      paddingLeft: spacing.sm,
                      paddingRight: spacing.sm,
                      borderRadius: radius.sm,
                      border: `1px solid ${colors.borderStrong}`,
                      backgroundColor: colors.surface,
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    <AppText variant="caption" weight="semiBold" color={colors.ink}>
                      Mark delivered
                    </AppText>
                  </button>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      </Sheet>

      {collecting ? (
        <RecordPaymentSheet
          visible={collecting !== null}
          onClose={() => setCollecting(null)}
          project={collecting.item.project}
          customerName={collecting.item.customerName}
          paidSoFar={collecting.item.paid}
          pastPayments={entries.filter(
            (e) =>
              e.type === 'income' &&
              e.source === 'job_payment' &&
              e.projectId === collecting.item.project.id,
          )}
          mode={collecting.mode}
        />
      ) : null}

      <ExportStatementSheet
        visible={exportSheetOpen}
        onClose={() => setExportSheetOpen(false)}
        entries={entries}
        projects={projects}
        customers={customers}
        receivables={receivables.items}
        business={businessQuery.data}
        activeMonthKey={monthKey}
        showAllTime={showAllTime}
        defaultFilter={tab}
      />

      <PaymentReceiptSheet
        visible={activeReceipt !== null}
        receipt={activeReceipt}
        onClose={() => setActiveReceipt(null)}
      />
    </div>
  );
}
