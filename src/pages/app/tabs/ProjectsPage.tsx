import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { SearchField } from '@/components/ui/SearchField';
import { Sheet } from '@/components/ui/Sheet';
import { SkeletonList } from '@/components/ui/Skeleton';
import { StatusPill } from '@/components/ui/StatusPill';
import { ChevronRightIcon, PlusIcon, ProjectsIcon } from '@/components/ui/icons';
import { repositoryErrorCopy, toRepositoryError, type ProjectFilter } from '@/data';
import { useAuth } from '@/features/auth/AuthProvider';
import { useCustomers } from '@/features/customers/queries';
import { useFinanceEntries } from '@/features/finance/queries';
import { projectPaymentSummary } from '@/features/finance/summary';
import { useProjects } from '@/features/projects/queries';
import { filterProjectsByTerm } from '@/features/projects/search';
import { daysUntil, dueLabel, formatNaira, formatShortDate } from '@/lib/date';
import { formatPhoneDisplay } from '@/lib/phone';
import { daysLate, isClosed, isOverdue, pillStatus } from '@/lib/projectStatus';
import { useDebouncedValue } from '@/lib/useDebouncedValue';
import { colors, layout, radius, spacing } from '@/theme';

const FILTERS: ReadonlyArray<{ value: ProjectFilter; label: string }> = [
  { value: 'active', label: 'Active' },
  { value: 'scheduled', label: 'Scheduled' },
  { value: 'pending', label: 'Pending' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'completed', label: 'Completed' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'archived', label: 'Archived' },
  { value: 'all', label: 'All' },
];

const EMPTY_COPY: Record<ProjectFilter, { title: string; description: string }> = {
  active: {
    title: 'No active jobs',
    description: 'Jobs appear here as soon as you create one for a customer.',
  },
  scheduled: {
    title: 'Nothing scheduled ahead',
    description: 'Set a proposed start date on any new or pending job to line up future work.',
  },
  pending: {
    title: 'Nothing pending',
    description: 'Jobs you have accepted but not started yet appear here.',
  },
  in_progress: {
    title: 'Nothing in progress',
    description: 'Jobs you have started appear here until you mark them completed.',
  },
  overdue: {
    title: 'Nothing overdue',
    description: 'Every open job is still inside its delivery date.',
  },
  all: { title: 'No projects yet', description: 'Create a job for any customer to start tracking it.' },
  completed: {
    title: 'Nothing completed',
    description: 'Finished work lands here until you mark it delivered.',
  },
  delivered: {
    title: 'Nothing delivered',
    description: 'Delivered jobs wait here until you archive them.',
  },
  archived: { title: 'Nothing archived', description: 'Archived jobs are hidden from active lists but never deleted.' },
};

function isValidFilter(value: string | null): value is ProjectFilter {
  return FILTERS.some((option) => option.value === value);
}

export function ProjectsPage() {
  const navigate = useNavigate();
  const { session } = useAuth();
  const isTailorStaff = session?.staffRole === 'tailor';
  const myStaffId = session?.staffMemberId;
  const [searchParams, setSearchParams] = useSearchParams();
  const paramFilter = searchParams.get('filter');
  const [filter, setFilter] = useState<ProjectFilter>(isValidFilter(paramFilter) ? paramFilter : 'active');
  const [assignedToMe, setAssignedToMe] = useState<boolean>(Boolean(isTailorStaff && myStaffId));
  const [term, setTerm] = useState('');
  const debouncedTerm = useDebouncedValue(term, 150);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [customerSearch, setCustomerSearch] = useState('');

  function selectFilter(next: ProjectFilter) {
    setFilter(next);
    if (searchParams.has('filter')) {
      const updated = new URLSearchParams(searchParams);
      if (next === 'active') updated.delete('filter');
      else updated.set('filter', next);
      setSearchParams(updated, { replace: true });
    }
  }

  const projects = useProjects(filter);
  const customers = useCustomers('');
  const financeEntries = useFinanceEntries();
  const entries = financeEntries.data ?? [];

  const names = useMemo(
    () => Object.fromEntries((customers.data ?? []).map((customer) => [customer.id, customer.fullName])),
    [customers.data],
  );

  const pickerCustomers = useMemo(() => {
    const q = customerSearch.trim().toLowerCase();
    const list = customers.data ?? [];
    if (!q) return list;
    return list.filter(
      (c) => c.fullName.toLowerCase().includes(q) || c.phoneE164.toLowerCase().includes(q),
    );
  }, [customers.data, customerSearch]);

  const allRows = projects.data ?? [];
  const rows = useMemo(() => {
    const scoped =
      assignedToMe && myStaffId
        ? allRows.filter((project) => project.assignedStaffId === myStaffId)
        : allRows;
    return filterProjectsByTerm(scoped, names, debouncedTerm);
  }, [allRows, assignedToMe, myStaffId, names, debouncedTerm]);
  const searching = debouncedTerm.trim().length > 0;
  const openCount = rows.filter((project) => !['delivered', 'archived'].includes(project.status)).length;
  const filterLabel = FILTERS.find((option) => option.value === filter)?.label.toLowerCase() ?? '';

  function openNewJobPicker() {
    setCustomerSearch('');
    setPickerOpen(true);
  }

  return (
    <Screen contentStyle={{ paddingTop: spacing.lg, gap: spacing.lg }} bottomPadding={spacing.xxl}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.md }}>
        <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md }}>
          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: spacing.xxs }}>
            <AppText variant="h1">Projects</AppText>
            <AppText variant="body" color={colors.inkMuted} tabular>
              {projects.isLoading
                ? 'Loading…'
                : filter === 'all'
                  ? `${rows.length} total${openCount ? ` · ${openCount} open` : ''}`
                  : `${rows.length} ${filterLabel}`}
            </AppText>
          </div>
          <Button
            label="New job"
            fullWidth={false}
            icon={<PlusIcon size={16} color={colors.white} />}
            onPress={openNewJobPicker}
            accessibilityHint="Pick a customer and start a new tailoring job"
            style={{
              minHeight: layout.touchTarget,
              paddingLeft: spacing.lg,
              paddingRight: spacing.lg,
              flexShrink: 0,
            }}
          />
        </div>

        <SearchField
          value={term}
          onChangeText={setTerm}
          placeholder="Search job or customer"
          accessibilityLabel="Search jobs by outfit or customer name"
        />

        <div
          role="tablist"
          aria-label="Project filters"
          className="no-scrollbar"
          style={{
            display: 'flex',
            flexDirection: 'row',
            gap: spacing.xs,
            overflowX: 'auto',
            paddingRight: layout.gutter,
          }}
        >
          {FILTERS.map((option) => {
            const selected = option.value === filter;
            return (
              <button
                key={option.value}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-label={`Show ${option.label.toLowerCase()} projects`}
                onClick={() => selectFilter(option.value)}
                className={selected ? undefined : 'dioks-row-btn'}
                style={{
                  minHeight: layout.touchTarget - 6,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  paddingLeft: spacing.md,
                  paddingRight: spacing.md,
                  borderRadius: radius.full,
                  border: `1px solid ${selected ? colors.primary : colors.border}`,
                  backgroundColor: selected ? colors.primary : colors.surface,
                  cursor: 'pointer',
                  flexShrink: 0,
                  whiteSpace: 'nowrap',
                }}
              >
                <AppText
                  variant="caption"
                  weight={selected ? 'semiBold' : 'medium'}
                  color={selected ? colors.canvas : colors.inkMuted}
                >
                  {option.label}
                </AppText>
              </button>
            );
          })}
        </div>

        {myStaffId ? (
          <div style={{ display: 'flex', flexDirection: 'row', gap: spacing.xs }}>
            {[
              { id: 'mine', label: 'Assigned to me', active: assignedToMe, onPress: () => setAssignedToMe(true) },
              { id: 'all', label: 'All studio jobs', active: !assignedToMe, onPress: () => setAssignedToMe(false) },
            ].map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={chip.onPress}
                style={{
                  minHeight: 38,
                  paddingLeft: spacing.md,
                  paddingRight: spacing.md,
                  borderRadius: radius.full,
                  border: `1px solid ${chip.active ? colors.primary : colors.border}`,
                  backgroundColor: chip.active ? colors.primaryTint : colors.surface,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                <AppText
                  variant="caption"
                  weight="semiBold"
                  color={chip.active ? colors.primaryDeep : colors.inkMuted}
                >
                  {chip.label}
                </AppText>
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {projects.isLoading ? (
        <SkeletonList rows={4} />
      ) : projects.isError ? (
        <EmptyState
          tone="error"
          icon={<ProjectsIcon size={26} color={colors.danger} />}
          title="Could not load projects"
          description={repositoryErrorCopy[toRepositoryError(projects.error).code]}
          actionLabel="Try again"
          onAction={() => void projects.refetch()}
        />
      ) : rows.length === 0 ? (
        searching ? (
          <EmptyState
            icon={<ProjectsIcon size={26} color={colors.primary} />}
            title="No matching jobs"
            description={`No ${filterLabel} jobs match “${debouncedTerm.trim()}”.`}
            actionLabel="Clear search"
            onAction={() => setTerm('')}
          />
        ) : (
          <EmptyState
            icon={<ProjectsIcon size={26} color={colors.primary} />}
            title={EMPTY_COPY[filter].title}
            description={EMPTY_COPY[filter].description}
            actionLabel={filter === 'active' || filter === 'scheduled' || filter === 'all' ? 'New job' : undefined}
            onAction={filter === 'active' || filter === 'scheduled' || filter === 'all' ? openNewJobPicker : undefined}
          />
        )
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
          {rows.map((project) => {
            const late = isOverdue(project);
            const days = daysUntil(project.expectedDeliveryAt);
            const lateBy = daysLate(project);
            const hasScheduledStart = project.status === 'pending' && Boolean(project.proposedStartAt);
            const startDays = hasScheduledStart && project.proposedStartAt ? daysUntil(project.proposedStartAt) : null;
            const pay = projectPaymentSummary(project, entries);
            const isDebtor = project.status === 'delivered' && pay.balance > 0;
            const payLabel =
              !isTailorStaff && pay.charged > 0
                ? pay.balance === 0
                  ? 'Paid'
                  : isDebtor
                    ? `Debtor ${formatNaira(pay.balance)}`
                    : `Bal ${formatNaira(pay.balance)}`
                : null;

            const scheduleLine =
              hasScheduledStart && project.proposedStartAt && startDays !== null
                ? startDays < 0
                  ? `Planned start ${formatShortDate(project.proposedStartAt)} (${Math.abs(startDays)}d ago)`
                  : startDays === 0
                    ? `Starts today · ${formatShortDate(project.proposedStartAt)}`
                    : startDays === 1
                      ? `Starts tomorrow · ${formatShortDate(project.proposedStartAt)}`
                      : `Starts ${formatShortDate(project.proposedStartAt)} · in ${startDays} days`
                : null;

            return (
              <Card
                key={project.id}
                style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: layout.rowHeight }}
                accent={late ? 'danger' : undefined}
                onPress={() => navigate(`/projects/${project.id}`)}
                accessibilityLabel={`${project.name} for ${names[project.customerId] ?? 'customer'}, ${scheduleLine ?? dueLabel(days)}`}
              >
                <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: spacing.xxs }}>
                  <AppText variant="label" numberOfLines={1}>
                    {project.name}
                    {project.quantity && project.quantity > 1 ? ` × ${project.quantity}` : ''}
                  </AppText>
                  <AppText variant="caption" color={colors.inkMuted} numberOfLines={1}>
                    {names[project.customerId] ?? 'Customer'}
                    {project.assignedStaffName ? ` · ${project.assignedStaffName}` : ''}
                    {filter !== 'scheduled' && hasScheduledStart && project.proposedStartAt
                      ? ` · starts ${formatShortDate(project.proposedStartAt)}`
                      : ''}
                    {` · due ${formatShortDate(project.expectedDeliveryAt)}`}
                    {payLabel ? ` · ${payLabel}` : ''}
                  </AppText>
                  <AppText
                    variant="caption"
                    tabular
                    color={
                      late
                        ? colors.danger
                        : filter === 'scheduled' && startDays !== null
                          ? startDays < 0
                            ? colors.warning
                            : colors.primary
                          : colors.inkMuted
                    }
                  >
                    {late
                      ? `${lateBy} ${lateBy === 1 ? 'day late' : 'days late'}`
                      : filter === 'scheduled' && scheduleLine
                        ? scheduleLine
                        : isClosed(project.status)
                          ? `Closed ${formatShortDate(project.expectedDeliveryAt)}`
                          : dueLabel(days)}
                  </AppText>
                </div>
                <StatusPill status={pillStatus(project)} />
                <ChevronRightIcon size={16} color={colors.inkSubtle} />
              </Card>
            );
          })}
        </div>
      )}

      {filter === 'archived' && rows.length > 0 ? (
        <button
          type="button"
          aria-label="Browse archived jobs by year"
          onClick={() => navigate('/archived')}
          style={{
            minHeight: layout.touchTarget,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'none',
            border: 'none',
            cursor: 'pointer',
          }}
        >
          <AppText variant="caption" weight="semiBold" color={colors.primary}>
            Browse by year and reopen
          </AppText>
        </button>
      ) : null}

      <Sheet
        visible={pickerOpen}
        onClose={() => setPickerOpen(false)}
        title="Start a new job"
        subtitle="Pick the customer this outfit is for."
        footer={
          <Button
            label="Add a new customer instead"
            variant="secondary"
            onPress={() => {
              setPickerOpen(false);
              navigate('/customers/new');
            }}
          />
        }
      >
        <SearchField
          value={customerSearch}
          onChangeText={setCustomerSearch}
          placeholder="Search customer name or phone"
          accessibilityLabel="Search customer for new job"
        />

        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs, maxHeight: 280, overflowY: 'auto' }}>
          {pickerCustomers.length === 0 ? (
            <AppText variant="body" color={colors.inkMuted} center style={{ paddingTop: spacing.lg, paddingBottom: spacing.lg }}>
              No matching customers. Add them below to start a job.
            </AppText>
          ) : (
            pickerCustomers.map((customer) => (
              <button
                key={customer.id}
                type="button"
                className="dioks-row-btn"
                onClick={() => {
                  setPickerOpen(false);
                  navigate(`/customers/${customer.id}/projects/new`);
                }}
                style={{
                  width: '100%',
                  minHeight: 56,
                  display: 'flex',
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: spacing.md,
                  padding: spacing.sm,
                  borderRadius: radius.md,
                  border: `1px solid ${colors.hairline}`,
                  backgroundColor: colors.surface,
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <Avatar name={customer.fullName} uri={customer.photoUrl} size="sm" />
                <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 1 }}>
                  <AppText variant="label" numberOfLines={1}>
                    {customer.fullName}
                  </AppText>
                  <AppText variant="caption" color={colors.inkMuted} tabular numberOfLines={1}>
                    {formatPhoneDisplay(customer.phoneE164)}
                  </AppText>
                </div>
                <ChevronRightIcon size={16} color={colors.inkSubtle} />
              </button>
            ))
          )}
        </div>
      </Sheet>
    </Screen>
  );
}
