import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ReadOnlyBanner } from '@/components/ui/ReadOnlyBanner';
import { SegmentedTabs } from '@/components/ui/SegmentedTabs';
import { Skeleton, SkeletonList } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { UpgradePromptCard } from '@/components/ui/UpgradePromptCard';
import { CheckIcon, ChevronRightIcon, MessageCircleIcon, WalletIcon } from '@/components/ui/icons';
import { repositoryErrorCopy, toRepositoryError } from '@/data';
import { useAuth } from '@/features/auth/AuthProvider';
import { useCustomers } from '@/features/customers/queries';
import { RecordPaymentSheet } from '@/features/finance/RecordPaymentSheet';
import { useFinanceEntries } from '@/features/finance/queries';
import {
  buildDebtorReminderMessage,
  collectReceivables,
  groupReceivablesByCustomer,
  type CustomerReceivableGroup,
  type ProjectReceivable,
} from '@/features/finance/summary';
import { featureAllowed, staffRoleCanAccessFeature } from '@/features/plans/entitlements';
import { useProjects } from '@/features/projects/queries';
import { useBusiness } from '@/features/settings/queries';
import { usePlanKey, useReadOnly } from '@/features/subscription/queries';
import { useSystemConfig } from '@/features/system/queries';
import { formatNaira } from '@/lib/date';
import { goBack, openExternalUrl } from '@/lib/navigation';
import { whatsappUrl } from '@/lib/phone';
import { colors, layout, radius, spacing } from '@/theme';

type FilterTab = 'all' | 'delivered';

export function DebtorsPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { session } = useAuth();
  const planKey = usePlanKey();
  const sysConfig = useSystemConfig();
  const readOnly = useReadOnly();
  const staffRole = session?.staffRole;

  const entriesQuery = useFinanceEntries();
  const projectsQuery = useProjects('all');
  const customersQuery = useCustomers('');
  const businessQuery = useBusiness();

  const [tab, setTab] = useState<FilterTab>('all');
  const [collecting, setCollecting] = useState<{
    item: ProjectReceivable;
    mode: 'payment' | 'deliver';
  } | null>(null);

  const entries = entriesQuery.data ?? [];
  const projects = projectsQuery.data ?? [];
  const customers = customersQuery.data ?? [];
  const businessName = businessQuery.data?.businessName;

  const receivables = useMemo(
    () => collectReceivables(projects, customers, entries),
    [projects, customers, entries],
  );

  const allGroups = useMemo(
    () => groupReceivablesByCustomer(receivables.items, customers),
    [receivables.items, customers],
  );

  const deliveredGroups = useMemo(
    () => allGroups.filter((group) => group.hasDeliveredDebt),
    [allGroups],
  );

  const visibleGroups = tab === 'delivered' ? deliveredGroups : allGroups;
  const pendingJobBalance = Math.max(0, receivables.totalReceivable - receivables.totalDebtorBalance);

  const isLoading = entriesQuery.isLoading || projectsQuery.isLoading || customersQuery.isLoading;
  const firstError = entriesQuery.error ?? projectsQuery.error ?? customersQuery.error;
  const errorMessage = firstError ? repositoryErrorCopy[toRepositoryError(firstError).code] : null;

  function remindCustomer(group: CustomerReceivableGroup) {
    const message = buildDebtorReminderMessage(group, businessName);
    const url = whatsappUrl(group.customerPhone, message);
    if (!url) {
      toast.show({
        message: `${group.customerName} does not have a valid WhatsApp phone number saved.`,
        tone: 'danger',
      });
      return;
    }
    openExternalUrl(url);
  }

  if (!staffRoleCanAccessFeature('debtors', staffRole)) {
    return (
      <UpgradePromptCard
        roleRestricted
        title="Debtors overview is restricted"
        description="Your staff role focuses on measurements, production, and due dates. Contact the studio owner for customer balances."
        backTo="/home"
      />
    );
  }

  if (!featureAllowed('debtors', planKey, staffRole, sysConfig.data)) {
    return (
      <UpgradePromptCard
        requiredPlan="standard"
        title="Studio Debtors overview unlocks on Standard"
        description="Track every customer owing across all delivered and active jobs in one place and send WhatsApp reminders on Standard or Premium."
        extraNote="Per-job balances remain visible inside each individual Job on Basic."
        backTo="/home"
      />
    );
  }

  return (
    <div style={{ position: 'relative', flex: 1, height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <Screen contentStyle={{ paddingTop: spacing.md, gap: spacing.lg }} bottomPadding={spacing.xxl}>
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

          <Button
            label="Daily cash book"
            variant="secondary"
            fullWidth={false}
            icon={<WalletIcon size={15} color={colors.ink} />}
            onPress={() => navigate('/income')}
            style={{
              minHeight: 40,
              paddingLeft: spacing.sm + 4,
              paddingRight: spacing.sm + 4,
              whiteSpace: 'nowrap',
            }}
          />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xxs }}>
          <AppText variant="h1">Debtors & balances</AppText>
          <AppText variant="body" color={colors.inkMuted}>
            Everyone owing your studio, grouped by customer for quick follow-up.
          </AppText>
        </div>

        {readOnly ? (
          <ReadOnlyBanner
            onRenew={() => navigate('/settings/subscription')}
            message="Balances stay readable. Renew to record payments."
          />
        ) : null}

        {isLoading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.md }}>
            <Skeleton height={132} />
            <SkeletonList rows={4} />
          </div>
        ) : errorMessage ? (
          <EmptyState
            tone="error"
            icon={<WalletIcon size={26} color={colors.danger} />}
            title="Could not load debtors"
            description={errorMessage}
            actionLabel="Try again"
            onAction={() => {
              void entriesQuery.refetch();
              void projectsQuery.refetch();
              void customersQuery.refetch();
            }}
          />
        ) : allGroups.length === 0 ? (
          <EmptyState
            icon={<CheckIcon size={26} color={colors.success} />}
            title="All settled — nobody owes you"
            description="Every active and delivered job with a price set has been paid in full."
            actionLabel="Open daily cash book"
            onAction={() => navigate('/income')}
          />
        ) : (
          <>
            <Card
              texture
              accent={deliveredGroups.length > 0 ? 'danger' : 'gold'}
              style={{ gap: spacing.md }}
            >
              <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <AppText variant="caption" color={colors.inkMuted}>
                    Total unpaid across {allGroups.length} {allGroups.length === 1 ? 'person' : 'people'}
                  </AppText>
                  <AppText
                    variant="display"
                    weight="bold"
                    tabular
                    color={deliveredGroups.length > 0 ? colors.danger : colors.warning}
                  >
                    {formatNaira(receivables.totalReceivable)}
                  </AppText>
                </div>
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: radius.full,
                    backgroundColor: deliveredGroups.length > 0 ? colors.dangerSoft : colors.warningSoft,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <WalletIcon size={20} color={deliveredGroups.length > 0 ? colors.danger : colors.warning} />
                </div>
              </div>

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
                    Delivered debtors
                  </AppText>
                  <AppText variant="h3" weight="bold" tabular color={deliveredGroups.length > 0 ? colors.danger : colors.inkMuted}>
                    {formatNaira(receivables.totalDebtorBalance)}
                  </AppText>
                  <AppText variant="caption" color={colors.inkSubtle} tabular>
                    {deliveredGroups.length} {deliveredGroups.length === 1 ? 'person' : 'people'}
                  </AppText>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <AppText variant="caption" color={colors.inkMuted}>
                    In-progress / ready
                  </AppText>
                  <AppText variant="h3" weight="bold" tabular color={pendingJobBalance > 0 ? colors.warning : colors.inkMuted}>
                    {formatNaira(pendingJobBalance)}
                  </AppText>
                  <AppText variant="caption" color={colors.inkSubtle} tabular>
                    {receivables.items.length - receivables.debtors.length}{' '}
                    {receivables.items.length - receivables.debtors.length === 1 ? 'job' : 'jobs'}
                  </AppText>
                </div>
              </div>
            </Card>

            <SegmentedTabs<FilterTab>
              accessibilityLabel="Filter people owing"
              value={tab}
              onChange={setTab}
              options={[
                { value: 'all', label: 'All owing', count: allGroups.length },
                { value: 'delivered', label: 'Delivered debtors', count: deliveredGroups.length },
              ]}
            />

            {visibleGroups.length === 0 ? (
              <EmptyState
                icon={<CheckIcon size={24} color={colors.success} />}
                title="No delivered debtors"
                description="Customers with unpaid balances still have their outfits in the studio."
                actionLabel="Show all owing"
                onAction={() => setTab('all')}
              />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.md }}>
                {visibleGroups.map((group) => (
                  <Card
                    key={group.customerId}
                    accent={group.hasDeliveredDebt ? 'danger' : 'gold'}
                    style={{ gap: spacing.sm }}
                  >
                    <button
                      type="button"
                      onClick={() => navigate(`/customers/${group.customerId}`)}
                      aria-label={`Open ${group.customerName}'s profile`}
                      style={{
                        width: '100%',
                        minHeight: layout.touchTarget,
                        display: 'flex',
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: spacing.sm,
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        textAlign: 'left',
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flex: 1, minWidth: 0 }}>
                        <Avatar name={group.customerName} uri={group.customerPhotoUrl} size="md" />
                        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 1 }}>
                          <AppText variant="label" weight="bold" numberOfLines={1}>
                            {group.customerName}
                          </AppText>
                          <AppText
                            variant="caption"
                            color={group.hasDeliveredDebt ? colors.danger : colors.inkMuted}
                            numberOfLines={1}
                            tabular
                          >
                            {group.hasDeliveredDebt
                              ? `Debtor · ${group.debtorJobCount} delivered ${group.debtorJobCount === 1 ? 'job' : 'jobs'} unpaid`
                              : `${group.jobCount} ${group.jobCount === 1 ? 'job' : 'jobs'} awaiting balance`}
                            {group.hasDeliveredDebt && group.jobCount > group.debtorJobCount
                              ? ` · +${group.jobCount - group.debtorJobCount} active`
                              : ''}
                          </AppText>
                        </div>
                      </div>

                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                        <AppText
                          variant="h3"
                          weight="bold"
                          tabular
                          color={group.hasDeliveredDebt ? colors.danger : colors.warning}
                        >
                          {formatNaira(group.totalBalance)}
                        </AppText>
                        <ChevronRightIcon size={16} color={colors.inkSubtle} />
                      </div>
                    </button>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
                      {group.jobs.map((item) => (
                        <div
                          key={item.project.id}
                          style={{
                            display: 'flex',
                            flexDirection: 'row',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: spacing.sm,
                            paddingTop: spacing.xs + 2,
                            paddingBottom: 2,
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
                              textAlign: 'left',
                              cursor: 'pointer',
                            }}
                          >
                            <AppText variant="label" numberOfLines={1}>
                              {item.project.name}
                            </AppText>
                            <AppText
                              variant="caption"
                              color={item.isDebtor ? colors.danger : colors.inkMuted}
                              tabular
                              numberOfLines={1}
                            >
                              {item.isDebtor
                                ? 'Delivered · Debtor'
                                : item.project.status === 'completed'
                                  ? 'Ready for pickup'
                                  : 'In progress'}
                              {` · Paid ${formatNaira(item.paid)} / ${formatNaira(item.charged)}`}
                            </AppText>
                          </button>

                          <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                            {item.project.status === 'completed' && !readOnly ? (
                              <button
                                type="button"
                                onClick={() => setCollecting({ item, mode: 'deliver' })}
                                style={{
                                  minHeight: 40,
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
                                minHeight: 40,
                                paddingLeft: spacing.sm + 4,
                                paddingRight: spacing.sm + 4,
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
                          </div>
                        </div>
                      ))}
                    </div>

                    {group.customerPhone ? (
                      <div style={{ paddingTop: spacing.xs, borderTop: `1px solid ${colors.hairline}` }}>
                        <button
                          type="button"
                          onClick={() => remindCustomer(group)}
                          aria-label={`Send WhatsApp balance reminder to ${group.customerName}`}
                          style={{
                            width: '100%',
                            minHeight: layout.touchTarget,
                            borderRadius: radius.md,
                            border: 'none',
                            backgroundColor: colors.whatsappDeep,
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: spacing.xs,
                            cursor: 'pointer',
                          }}
                        >
                          <MessageCircleIcon size={16} color={colors.white} />
                          <AppText variant="caption" weight="semiBold" color={colors.white}>
                            Remind {group.customerName.split(' ')[0]} on WhatsApp
                          </AppText>
                        </button>
                      </div>
                    ) : null}
                  </Card>
                ))}
              </div>
            )}
          </>
        )}
      </Screen>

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
    </div>
  );
}
