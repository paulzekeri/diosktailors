import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { Screen } from '@/components/layout/Screen';
import { AppBackdrop } from '@/components/ui/AppBackdrop';
import { AppText } from '@/components/ui/AppText';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { StatusPill } from '@/components/ui/StatusPill';
import {
  AlertTriangleIcon,
  BellIcon,
  CalendarIcon,
  CheckIcon,
  ChevronRightIcon,
  CommunityIcon,
  CustomersIcon,
  DueIcon,
  HelpIcon,
  MessageCircleIcon,
  PlusIcon,
  ProjectsIcon,
  UserPlusIcon,
  WalletIcon,
} from '@/components/ui/icons';
import { repositoryErrorCopy, toRepositoryError } from '@/data';
import { useAuth } from '@/features/auth/AuthProvider';
import { useCustomers } from '@/features/customers/queries';
import { buildDueItems, type DueItem } from '@/features/due/engine';
import { useFinanceEntries } from '@/features/finance/queries';
import {
  collectReceivables,
  currentMonthKey,
  formatMonthHeading,
  groupReceivablesByCustomer,
  summarizeMonthFinance,
} from '@/features/finance/summary';
import {
  PLAN_NAMES,
  STAFF_ROLE_META,
  featureAllowed,
  maxStaffSeatsForPlan,
  planSupportsStaff,
  staffRoleCanAccessFeature,
  staffRoleCanAccessSettingsArea,
} from '@/features/plans/entitlements';
import { useProjects } from '@/features/projects/queries';
import { useBusiness } from '@/features/settings/queries';
import { useStaffMembers } from '@/features/staff/queries';
import { usePlanKey, useSubscription } from '@/features/subscription/queries';
import { useSystemConfig } from '@/features/system/queries';
import { WhatsAppSheet } from '@/features/whatsapp/WhatsAppSheet';
import { daysLeftLabel, daysUntil, dueLabel, formatLongDate, formatNaira, formatShortDate } from '@/lib/date';
import { todayInZone } from '@/lib/timeZone';
import { alpha, colors, layout, onCanvas, radius, shadows, spacing } from '@/theme';

const BACKDROP_VARIANT: 'forest' | 'night' =
  import.meta.env?.VITE_BACKDROP === 'night' ? 'night' : 'forest';

export function HomePage() {
  const { session } = useAuth();
  const navigate = useNavigate();
  const planKey = usePlanKey();
  const sysConfig = useSystemConfig();
  const staffRole = session?.staffRole;
  const canSeeFinance = featureAllowed('income_tracker', planKey, staffRole, sysConfig.data);
  const canSeeDebtors = featureAllowed('debtors', planKey, staffRole, sysConfig.data);
  const canManageSubscription = staffRoleCanAccessSettingsArea('subscription', staffRole);
  const isPremiumOwner = planSupportsStaff(planKey, sysConfig.data) && staffRoleCanAccessSettingsArea('staff', staffRole);
  const maxSeats = maxStaffSeatsForPlan(planKey, sysConfig.data);

  const businessQuery = useBusiness();
  const subscriptionQuery = useSubscription();
  const customersQuery = useCustomers('');
  const projectsQuery = useProjects('all');
  const financeQuery = useFinanceEntries();
  const staffQuery = useStaffMembers(isPremiumOwner);
  const [waItem, setWaItem] = useState<DueItem | null>(null);

  const business = businessQuery.data ?? null;
  const subscription = subscriptionQuery.data ?? null;
  const customers = customersQuery.data ?? [];
  const projects = projectsQuery.data ?? [];
  const financeEntries = financeQuery.data ?? [];
  const staffMembers = staffQuery.data ?? [];

  const loading =
    businessQuery.isLoading ||
    subscriptionQuery.isLoading ||
    customersQuery.isLoading ||
    projectsQuery.isLoading ||
    financeQuery.isLoading;

  const firstError =
    businessQuery.error ??
    subscriptionQuery.error ??
    customersQuery.error ??
    projectsQuery.error ??
    financeQuery.error;
  const error = firstError ? repositoryErrorCopy[toRepositoryError(firstError).code] : null;

  const due = useMemo(
    () =>
      buildDueItems({
        projects,
        customers,
        today: todayInZone(business?.timezone ?? 'Africa/Lagos'),
        windowDays: 7,
      }),
    [projects, customers, business?.timezone],
  );

  const stats = useMemo(() => {
    const monthPrefix = new Date().toISOString().slice(0, 7);
    return {
      customers: customers.length,
      active: projects.filter((p) => p.status === 'pending' || p.status === 'in_progress').length,
      dueThisWeek: due.filter(
        (item) => (item.kind === 'delivery' || item.kind === 'follow_up') && item.daysUntil >= 0,
      ).length,
      completedThisMonth: projects.filter(
        (p) => p.status === 'completed' && p.expectedDeliveryAt.startsWith(monthPrefix),
      ).length,
    };
  }, [customers.length, projects, due]);

  const firstName = session?.fullName?.split(' ')[0] ?? 'there';
  const deliveries = due
    .filter((item) => item.kind === 'delivery' || item.kind === 'follow_up' || item.kind === 'start')
    .slice(0, 3);
  const celebrations = due.filter((item) => item.kind === 'birthday' || item.kind === 'anniversary');
  const overdueCount = due.filter((item) => item.daysUntil < 0).length;
  const todayCount = due.filter((item) => item.daysUntil === 0).length;
  const weekCount = due.filter((item) => item.daysUntil > 0).length;
  const urgentCount = overdueCount + todayCount;
  const thisMonthKey = currentMonthKey();
  const monthFinance = useMemo(
    () => summarizeMonthFinance(financeEntries, thisMonthKey),
    [financeEntries, thisMonthKey],
  );
  const receivables = useMemo(
    () => collectReceivables(projects, customers, financeEntries),
    [projects, customers, financeEntries],
  );
  const customerDebtors = useMemo(
    () => groupReceivablesByCustomer(receivables.items, customers),
    [receivables.items, customers],
  );
  const deliveredDebtorPeople = useMemo(
    () => customerDebtors.filter((group) => group.hasDeliveredDebt).length,
    [customerDebtors],
  );
  const debtorPreviewNames = useMemo(() => {
    const names = customerDebtors.slice(0, 3).map((group) => group.customerName.split(' ')[0]);
    if (customerDebtors.length > 3) {
      return `${names.join(', ')} +${customerDebtors.length - 3} more`;
    }
    return names.join(', ');
  }, [customerDebtors]);
  const scheduledProjects = useMemo(
    () =>
      projects
        .filter((p) => p.status === 'pending' && Boolean(p.proposedStartAt))
        .sort((a, b) => (a.proposedStartAt ?? '').localeCompare(b.proposedStartAt ?? '')),
    [projects],
  );

  const planTierLabel = `${PLAN_NAMES[planKey]} Plan`;

  const subscriptionTitle =
    subscription?.status === 'trialing'
      ? `${planTierLabel} · Free trial`
      : subscription?.status === 'active'
        ? `${planTierLabel} · Active`
        : subscription?.status === 'expired'
          ? `${planTierLabel} · Expired`
          : subscription?.status === 'cancelled'
            ? `${planTierLabel} · Cancelled`
            : '';

  const subscriptionDetail =
    subscription?.status === 'trialing'
      ? `Ends ${formatLongDate(subscription.trialEndsAt)} · everything unlocked`
      : subscription?.status === 'expired'
        ? 'Renew to create and edit. Your records are safe and readable.'
        : subscription?.currentPeriodEnd
          ? `${subscription.planName} · renews ${formatLongDate(subscription.currentPeriodEnd)}`
          : (subscription?.planName ?? '');

  const subscriptionBadge =
    subscription?.status === 'trialing'
      ? daysLeftLabel(subscription.trialEndsAt)
      : subscription?.status === 'active'
        ? 'Active'
        : subscription?.status === 'expired'
          ? 'Read-only'
          : 'Cancelled';

  const trialDaysLeft = subscription?.status === 'trialing' ? daysUntil(subscription.trialEndsAt) : null;

  const badgeTone =
    subscription?.status === 'active'
      ? { fg: colors.success, bg: colors.successSoft }
      : subscription?.status === 'expired'
        ? { fg: colors.danger, bg: colors.dangerSoft }
        : subscription?.status === 'cancelled'
          ? { fg: colors.inkMuted, bg: colors.surfaceMuted }
          : trialDaysLeft !== null && trialDaysLeft <= 3
            ? { fg: colors.warning, bg: colors.warningSoft }
            : { fg: colors.primary, bg: colors.primaryTint };

  return (
    <div style={{ position: 'relative', flex: 1, height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <AppBackdrop variant={BACKDROP_VARIANT} />
      <Screen
        contentStyle={{ paddingTop: spacing.lg, gap: spacing.lg }}
        bottomPadding={spacing.xxl}
        ambience="none"
      >
        <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md }}>
          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: spacing.xxs }}>
            <AppText variant="caption" color={onCanvas.muted}>
              {business?.businessName ?? 'Your studio'}
            </AppText>
            <AppText variant="h2" color={onCanvas.strong} numberOfLines={1}>
              Hello, {firstName}
            </AppText>
          </div>
          <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: spacing.xs, flexShrink: 0 }}>
            <button
              type="button"
              className="dioks-nav-tab"
              aria-label={urgentCount > 0 ? `Notifications, ${urgentCount} urgent` : 'Notifications'}
              onClick={() => navigate('/notifications')}
              style={{
                position: 'relative',
                width: layout.touchTarget,
                height: layout.touchTarget,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: radius.full,
                background: 'none',
                border: 'none',
                cursor: 'pointer',
              }}
            >
              <BellIcon size={20} color={onCanvas.strong} />
              {urgentCount > 0 ? (
                <span
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    top: 10,
                    right: 11,
                    width: 8,
                    height: 8,
                    borderRadius: radius.full,
                    backgroundColor: colors.danger,
                    border: '1.5px solid #102118',
                  }}
                />
              ) : null}
            </button>
            <button
              type="button"
              className="dioks-nav-tab"
              aria-label="Support"
              onClick={() => navigate('/support')}
              style={{
                width: layout.touchTarget,
                height: layout.touchTarget,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: radius.full,
                background: 'none',
                border: 'none',
                cursor: 'pointer',
              }}
            >
              <HelpIcon size={20} color={onCanvas.strong} />
            </button>
            <button
              type="button"
              className="dioks-nav-tab"
              aria-label="Open studio menu"
              onClick={() => navigate('/more')}
              style={{
                padding: 2,
                background: 'none',
                border: 'none',
                borderRadius: radius.full,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Avatar name={business?.businessName ?? firstName} uri={business?.logoUrl} size="md" />
            </button>
          </div>
        </div>

        {subscription && canManageSubscription ? (
          <Card
            style={{ paddingTop: spacing.md, paddingBottom: spacing.md, backgroundColor: badgeTone.bg, borderColor: badgeTone.bg }}
            texture
            onPress={() => navigate('/settings/subscription')}
            accessibilityLabel={`${subscriptionTitle}: ${subscriptionDetail}`}
          >
            <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: spacing.xxs }}>
                <AppText variant="label">{subscriptionTitle}</AppText>
                <AppText variant="caption" color={colors.inkMuted}>
                  {subscriptionDetail}
                </AppText>
              </div>
              <div
                style={{
                  paddingLeft: spacing.sm + 2,
                  paddingRight: spacing.sm + 2,
                  paddingTop: spacing.xs,
                  paddingBottom: spacing.xs,
                  borderRadius: radius.full,
                  border: `1px solid ${alpha(badgeTone.fg, 0.24)}`,
                  backgroundColor: colors.surface,
                  flexShrink: 0,
                }}
              >
                <AppText variant="caption" weight="semiBold" color={badgeTone.fg}>
                  {subscriptionBadge}
                </AppText>
              </div>
            </div>
          </Card>
        ) : null}

        {!loading && !error ? (
          <Card
            style={{ gap: spacing.sm }}
            accent={overdueCount > 0 ? 'danger' : undefined}
            onPress={() => navigate('/due')}
            accessibilityLabel={`Due today: ${overdueCount} overdue, ${todayCount} today, ${weekCount} this week`}
          >
            <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <AppText variant="label">Today</AppText>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                <AppText variant="caption" weight="semiBold" color={colors.primary}>
                  Open Due
                </AppText>
                <ChevronRightIcon size={14} color={colors.primary} />
              </span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'stretch' }}>
              {[
                { label: 'Overdue', value: overdueCount, tone: overdueCount > 0 ? colors.danger : colors.inkMuted },
                { label: 'Due today', value: todayCount, tone: todayCount > 0 ? colors.ink : colors.inkMuted },
                { label: 'Next 7 days', value: weekCount, tone: weekCount > 0 ? colors.ink : colors.inkMuted },
              ].map((entry) => (
                <div key={entry.label} style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <AppText variant="h2" weight="bold" tabular color={entry.tone}>
                    {entry.value}
                  </AppText>
                  <AppText variant="caption" color={colors.inkMuted}>
                    {entry.label}
                  </AppText>
                </div>
              ))}
            </div>
          </Card>
        ) : null}

        {!loading && !error && canSeeDebtors && customerDebtors.length > 0 ? (
          <Card
            accent={deliveredDebtorPeople > 0 ? 'danger' : 'gold'}
            onPress={() => navigate('/debtors')}
            accessibilityLabel={`Open debtors list: ${customerDebtors.length} ${customerDebtors.length === 1 ? 'person owes' : 'people owe'} ${formatNaira(receivables.totalReceivable)}`}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: spacing.md,
              paddingTop: spacing.md,
              paddingBottom: spacing.md,
            }}
          >
            <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
              <AppText variant="label" weight="semiBold">
                {deliveredDebtorPeople > 0
                  ? `Debtors · ${customerDebtors.length} ${customerDebtors.length === 1 ? 'person owes' : 'people owe'} you`
                  : `Balances · ${customerDebtors.length} ${customerDebtors.length === 1 ? 'person owes' : 'people owe'} you`}
              </AppText>
              <AppText variant="caption" color={colors.inkMuted} numberOfLines={1}>
                {debtorPreviewNames}
                {deliveredDebtorPeople > 0
                  ? ` · ${deliveredDebtorPeople} already delivered`
                  : ''}
              </AppText>
            </div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: spacing.xs, flexShrink: 0 }}>
              <AppText
                variant="label"
                weight="bold"
                tabular
                color={deliveredDebtorPeople > 0 ? colors.danger : colors.warning}
              >
                {formatNaira(receivables.totalReceivable)}
              </AppText>
              <ChevronRightIcon size={16} color={colors.inkSubtle} />
            </div>
          </Card>
        ) : null}

        {loading ? (
          <Card style={{ minHeight: 96, justifyContent: 'center' }}>
            <AppText variant="body" color={colors.inkMuted}>
              Loading your studio…
            </AppText>
          </Card>
        ) : error ? (
          <Card style={{ minHeight: 96, justifyContent: 'center' }}>
            <AppText variant="body" color={colors.danger}>
              {error}
            </AppText>
          </Card>
        ) : (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: spacing.sm }}>
              {[
                {
                  label: 'Customers',
                  value: stats.customers,
                  icon: <CustomersIcon size={18} color={colors.primary} />,
                  to: '/customers',
                },
                {
                  label: 'Active jobs',
                  value: stats.active,
                  icon: <ProjectsIcon size={18} color={colors.primary} />,
                  to: '/projects',
                },
                {
                  label: 'Due this week',
                  value: stats.dueThisWeek,
                  icon: <DueIcon size={18} color={colors.primary} />,
                  to: '/due',
                },
                {
                  label: 'Completed this month',
                  value: stats.completedThisMonth,
                  icon: <CheckIcon size={18} color={colors.primary} />,
                  to: '/projects',
                },
              ].map((item) => (
                <Card
                  key={item.label}
                  style={{ paddingTop: spacing.lg, paddingBottom: spacing.lg, paddingLeft: spacing.md, paddingRight: spacing.md, gap: spacing.xxs }}
                  texture
                  onPress={() => navigate(item.to)}
                  accessibilityLabel={`${item.label}: ${item.value}`}
                >
                  <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                    <AppText variant="display" weight="bold" tabular>
                      {item.value}
                    </AppText>
                    <div
                      style={{
                        width: 30,
                        height: 30,
                        borderRadius: radius.full,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: colors.primaryTint,
                      }}
                    >
                      {item.icon}
                    </div>
                  </div>
                  <AppText variant="caption" color={colors.inkMuted}>
                    {item.label}
                  </AppText>
                </Card>
              ))}
            </div>

            {canSeeFinance ? (
              <Card
                style={{ gap: spacing.sm }}
                accent={monthFinance.verdict === 'loss' ? 'danger' : monthFinance.verdict === 'profit' ? 'primary' : undefined}
                onPress={() => navigate('/income')}
                accessibilityLabel={`Open income and expenses tracker for ${formatMonthHeading(thisMonthKey)}`}
              >
                <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
                    <WalletIcon size={16} color={colors.primary} />
                    <AppText variant="label">{formatMonthHeading(thisMonthKey)} cashbook</AppText>
                  </div>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                    <AppText variant="caption" weight="semiBold" color={colors.primary}>
                      Cash book
                    </AppText>
                    <ChevronRightIcon size={14} color={colors.primary} />
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: spacing.sm }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <AppText variant="caption" color={colors.inkMuted}>
                      Income
                    </AppText>
                    <AppText variant="label" weight="bold" tabular color={colors.primary}>
                      {formatNaira(monthFinance.totalIncome)}
                    </AppText>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <AppText variant="caption" color={colors.inkMuted}>
                      Expenses
                    </AppText>
                    <AppText variant="label" weight="bold" tabular color={colors.danger}>
                      {formatNaira(monthFinance.totalExpenses)}
                    </AppText>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <AppText variant="caption" color={colors.inkMuted}>
                      {monthFinance.verdict === 'loss' ? 'Net loss' : 'Net profit'}
                    </AppText>
                    <AppText
                      variant="label"
                      weight="bold"
                      tabular
                      color={monthFinance.verdict === 'loss' ? colors.danger : colors.primary}
                    >
                      {monthFinance.netProfit > 0 ? '+' : monthFinance.netProfit < 0 ? '-' : ''}
                      {formatNaira(Math.abs(monthFinance.netProfit))}
                    </AppText>
                  </div>
                </div>

                {receivables.totalReceivable > 0 ? (
                  <AppText variant="caption" color={receivables.debtors.length > 0 ? colors.danger : colors.warning} tabular>
                    {formatNaira(receivables.totalReceivable)} in unpaid customer balances across {receivables.items.length}{' '}
                    {receivables.items.length === 1 ? 'job' : 'jobs'}
                    {receivables.debtors.length > 0
                      ? ` (${receivables.debtors.length} ${receivables.debtors.length === 1 ? 'debtor' : 'debtors'})`
                      : ''}
                  </AppText>
                ) : null}
              </Card>
            ) : canManageSubscription ? (
              <Card
                tone="brand"
                style={{ gap: spacing.xs }}
                onPress={() => navigate('/settings/subscription')}
                accessibilityLabel="Upgrade to Standard for studio income tracker and debtors overview"
              >
                <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
                    <WalletIcon size={16} color={colors.primary} />
                    <AppText variant="label">Studio cashbook · Standard</AppText>
                  </div>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                    <AppText variant="caption" weight="semiBold" color={colors.primary}>
                      Upgrade
                    </AppText>
                    <ChevronRightIcon size={14} color={colors.primary} />
                  </span>
                </div>
                <AppText variant="caption" color={colors.inkMuted}>
                  Record amount charged, payments, expenses &amp; profit inside each individual Job on Basic. Upgrade to Standard (₦5,000/yr) for monthly cashbook &amp; Debtors.
                </AppText>
              </Card>
            ) : null}

            {isPremiumOwner ? (
              <Card
                style={{ gap: spacing.sm }}
                onPress={() => navigate('/settings/staff')}
                accessibilityLabel={`Studio team: ${staffMembers.length} staff accounts created`}
              >
                <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm }}>
                  <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
                    <UserPlusIcon size={16} color={colors.primary} />
                    <AppText variant="label">Studio team</AppText>
                    <AppText variant="caption" tabular color={colors.inkMuted}>
                      · {staffMembers.length}/{maxSeats} seats
                    </AppText>
                  </div>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                    <AppText variant="caption" weight="semiBold" color={colors.primary}>
                      Manage
                    </AppText>
                    <ChevronRightIcon size={14} color={colors.primary} />
                  </span>
                </div>

                {staffMembers.length === 0 ? (
                  <AppText variant="caption" color={colors.inkMuted}>
                    Create up to {maxSeats} staff accounts (Tailor, Supervisor, or Secretary) and assign jobs from each project.
                  </AppText>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
                    {staffMembers.map((member, index) => {
                      const assignedCount = projects.filter(
                        (p) => p.assignedStaffId === member.id && (p.status === 'pending' || p.status === 'in_progress'),
                      ).length;
                      const roleMeta = STAFF_ROLE_META[member.role];
                      return (
                        <div
                          key={member.id}
                          style={{
                            display: 'flex',
                            flexDirection: 'row',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: spacing.sm,
                            paddingTop: index > 0 ? spacing.xs : 0,
                            borderTop: index > 0 ? `1px solid ${colors.hairline}` : 'none',
                          }}
                        >
                          <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flex: 1, minWidth: 0 }}>
                            <Avatar name={member.fullName} size="sm" />
                            <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 1 }}>
                              <AppText variant="label" numberOfLines={1}>
                                {member.fullName}
                              </AppText>
                              <AppText variant="caption" color={colors.inkMuted} numberOfLines={1}>
                                {roleMeta.badge} · {member.email}
                              </AppText>
                            </div>
                          </div>
                          <AppText
                            variant="caption"
                            weight="semiBold"
                            tabular
                            color={!member.active ? colors.danger : assignedCount > 0 ? colors.primary : colors.inkMuted}
                            style={{ flexShrink: 0 }}
                          >
                            {!member.active
                              ? 'Paused'
                              : assignedCount > 0
                                ? `${assignedCount} ${assignedCount === 1 ? 'job' : 'jobs'}`
                                : 'Active'}
                          </AppText>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Card>
            ) : null}

            <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
              <AppText variant="h3" color={onCanvas.strong}>
                Quick actions
              </AppText>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: spacing.xs }}>
                {(!staffRoleCanAccessFeature('debtors', staffRole)
                  ? [
                      {
                        label: 'Add customer',
                        icon: <PlusIcon size={18} color={colors.primary} />,
                        onPress: () => navigate('/customers/new'),
                      },
                      {
                        label: 'Projects',
                        icon: <ProjectsIcon size={18} color={colors.inkMuted} />,
                        onPress: () => navigate('/projects'),
                      },
                      {
                        label: 'Due',
                        icon: <DueIcon size={18} color={colors.primary} />,
                        onPress: () => navigate('/due'),
                      },
                      {
                        label: 'Community',
                        icon: <CommunityIcon size={18} color={colors.primaryDeep} />,
                        onPress: () => navigate('/community'),
                      },
                    ]
                  : [
                      {
                        label: 'Add customer',
                        icon: <PlusIcon size={18} color={colors.primary} />,
                        onPress: () => navigate('/customers/new'),
                      },
                      {
                        label:
                          canSeeDebtors && customerDebtors.length > 0
                            ? `Debtors (${customerDebtors.length})`
                            : 'Debtors',
                        icon: (
                          <AlertTriangleIcon
                            size={18}
                            color={
                              canSeeDebtors && deliveredDebtorPeople > 0
                                ? colors.danger
                                : canSeeDebtors && customerDebtors.length > 0
                                  ? colors.warning
                                  : colors.primary
                            }
                          />
                        ),
                        onPress: () => navigate('/debtors'),
                      },
                      {
                        label: 'Projects',
                        icon: <ProjectsIcon size={18} color={colors.inkMuted} />,
                        onPress: () => navigate('/projects'),
                      },
                      {
                        label: 'Income',
                        icon: <WalletIcon size={18} color={colors.primary} />,
                        onPress: () => navigate('/income'),
                      },
                    ]
                ).map((action) => (
                  <button
                    key={action.label}
                    type="button"
                    className="dioks-pressable-card"
                    aria-label={action.label}
                    onClick={action.onPress}
                    style={{
                      minHeight: 68,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: spacing.xs,
                      paddingTop: spacing.sm,
                      paddingBottom: spacing.sm,
                      paddingLeft: spacing.xs,
                      paddingRight: spacing.xs,
                      borderRadius: radius.md,
                      border: `1px solid ${colors.border}`,
                      backgroundColor: colors.surface,
                      cursor: 'pointer',
                      ...shadows.ambient,
                    }}
                  >
                    {action.icon}
                    <AppText variant="caption" weight="semiBold" color={colors.ink} center numberOfLines={2}>
                      {action.label}
                    </AppText>
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
              <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: spacing.sm }}>
                <AppText variant="h3" color={onCanvas.strong}>
                  Next up
                </AppText>
                <button
                  type="button"
                  aria-label="See all due items"
                  onClick={() => navigate('/due')}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                >
                  <AppText variant="caption" weight="semiBold" color={onCanvas.accent}>
                    See all
                  </AppText>
                </button>
              </div>
              {deliveries.length === 0 ? (
                <Card>
                  <AppText variant="body" color={colors.inkMuted}>
                    Nothing due in the next seven days.
                  </AppText>
                </Card>
              ) : (
                deliveries.map((item) => (
                  <Card
                    key={item.id}
                    style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md }}
                    accent={item.daysUntil < 0 ? 'danger' : undefined}
                    onPress={() => navigate(item.projectId ? `/projects/${item.projectId}` : `/customers/${item.customerId}`)}
                    accessibilityLabel={`${item.projectName ?? 'Delivery'} for ${item.customerName}, ${dueLabel(item.daysUntil)}`}
                  >
                    <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: spacing.xxs }}>
                      <AppText variant="label" numberOfLines={1}>
                        {item.projectName ?? item.customerName}
                      </AppText>
                      <AppText variant="caption" color={colors.inkMuted} numberOfLines={1}>
                        {item.kind === 'follow_up'
                          ? `${item.customerName} · ready for pickup`
                          : item.kind === 'start'
                            ? `${item.customerName} · scheduled start`
                            : item.customerName}
                      </AppText>
                      <AppText variant="caption" tabular color={item.daysUntil < 0 ? colors.danger : colors.inkMuted}>
                        {item.kind === 'start' && item.daysUntil < 0
                          ? `Planned start ${Math.abs(item.daysUntil)} ${Math.abs(item.daysUntil) === 1 ? 'day' : 'days'} ago`
                          : dueLabel(item.daysUntil)}
                      </AppText>
                    </div>
                    {item.daysUntil < 0 ? <StatusPill status="overdue" /> : null}
                    <ChevronRightIcon size={16} color={colors.inkSubtle} />
                  </Card>
                ))
              )}
              {scheduledProjects.length > 0 && scheduledProjects[0]?.proposedStartAt ? (
                <Card
                  style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md }}
                  onPress={() => navigate('/projects?filter=scheduled')}
                  accessibilityLabel={`View ${scheduledProjects.length} scheduled jobs`}
                >
                  <div
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: radius.full,
                      backgroundColor: colors.primaryTint,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <CalendarIcon size={17} color={colors.primary} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: spacing.xxs }}>
                    <AppText variant="label" weight="semiBold">
                      Scheduled ahead · {scheduledProjects.length}{' '}
                      {scheduledProjects.length === 1 ? 'job' : 'jobs'}
                    </AppText>
                    <AppText variant="caption" color={colors.inkMuted} numberOfLines={1}>
                      Next: {scheduledProjects[0].name} · starts{' '}
                      {formatShortDate(scheduledProjects[0].proposedStartAt)} (
                      {dueLabel(daysUntil(scheduledProjects[0].proposedStartAt)).toLowerCase()})
                    </AppText>
                  </div>
                  <ChevronRightIcon size={16} color={colors.inkSubtle} />
                </Card>
              ) : null}
            </div>

            {celebrations.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
                <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: spacing.sm }}>
                  <AppText variant="h3" color={onCanvas.strong}>
                    Celebrations
                  </AppText>
                  <AppText variant="caption" tabular color={onCanvas.muted}>
                    {celebrations.length}
                  </AppText>
                </div>
                {celebrations.map((item) => (
                  <Card key={item.id} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: spacing.xxs }}>
                      <AppText variant="label">{item.customerName}</AppText>
                      <AppText variant="caption" color={colors.inkMuted}>
                        {item.kind === 'birthday' ? 'Birthday' : 'Anniversary'} · {dueLabel(item.daysUntil)}
                      </AppText>
                    </div>
                    <button
                      type="button"
                      className="dioks-btn"
                      aria-label={`Send a WhatsApp greeting to ${item.customerName}`}
                      onClick={() => setWaItem(item)}
                      style={{
                        backgroundColor: colors.whatsappDeep,
                        borderRadius: radius.md,
                        paddingLeft: spacing.md,
                        paddingRight: spacing.md,
                        minHeight: 44,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 6,
                        border: 'none',
                        cursor: 'pointer',
                      }}
                    >
                      <MessageCircleIcon size={16} color={colors.white} />
                      <AppText variant="caption" weight="semiBold" color={colors.white}>
                        Wish
                      </AppText>
                    </button>
                  </Card>
                ))}
              </div>
            ) : null}

            {customers.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
                <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: spacing.sm }}>
                  <AppText variant="h3" color={onCanvas.strong}>
                    Recent customers
                  </AppText>
                  <button
                    type="button"
                    aria-label="See all customers"
                    onClick={() => navigate('/customers')}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                  >
                    <AppText variant="caption" weight="semiBold" color={onCanvas.accent}>
                      See all
                    </AppText>
                  </button>
                </div>
                <div
                  className="no-scrollbar"
                  style={{
                    display: 'flex',
                    flexDirection: 'row',
                    gap: spacing.lg,
                    paddingTop: spacing.xs,
                    paddingBottom: spacing.xs,
                    overflowX: 'auto',
                  }}
                >
                  {customers.slice(0, 6).map((customer) => (
                    <button
                      key={customer.id}
                      type="button"
                      className="dioks-nav-tab"
                      aria-label={`Open ${customer.fullName}`}
                      onClick={() => navigate(`/customers/${customer.id}`)}
                      style={{
                        width: 64,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: spacing.xs,
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        cursor: 'pointer',
                        flexShrink: 0,
                      }}
                    >
                      <Avatar name={customer.fullName} uri={customer.photoUrl} size="lg" />
                      <AppText variant="caption" center numberOfLines={2} color={onCanvas.muted}>
                        {customer.fullName.split(' ')[0]}
                      </AppText>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <Card style={{ gap: spacing.xs, backgroundColor: colors.surfaceMuted }} texture>
                <AppText variant="label">Your book is ready</AppText>
                <AppText variant="body" color={colors.inkMuted}>
                  Add the first customer and their measurements stay on file forever.
                </AppText>
                <Button label="Add customer" onPress={() => navigate('/customers/new')} />
              </Card>
            )}
          </>
        )}

        <WhatsAppSheet item={waItem} onClose={() => setWaItem(null)} />
      </Screen>
    </div>
  );
}
