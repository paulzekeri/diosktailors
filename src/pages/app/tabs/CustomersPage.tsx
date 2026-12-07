import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { SearchField } from '@/components/ui/SearchField';
import { SegmentedTabs } from '@/components/ui/SegmentedTabs';
import { SkeletonList } from '@/components/ui/Skeleton';
import { ChevronRightIcon, CustomersIcon, PlusIcon } from '@/components/ui/icons';
import { repositoryErrorCopy, toRepositoryError } from '@/data';
import { activeJobCounts, activeJobLabel, customerCountLabel, sectionByInitial } from '@/features/customers/list';
import { useCustomers, useDeletedCustomers } from '@/features/customers/queries';
import { useFinanceEntries } from '@/features/finance/queries';
import { collectReceivables, groupReceivablesByCustomer } from '@/features/finance/summary';
import { useProjects } from '@/features/projects/queries';
import { formatNaira } from '@/lib/date';
import { formatPhoneDisplay } from '@/lib/phone';
import { useDebouncedValue } from '@/lib/useDebouncedValue';
import { colors, layout, spacing } from '@/theme';

type CustomerFilter = 'all' | 'owing';

export function CustomersPage() {
  const navigate = useNavigate();
  const [term, setTerm] = useState('');
  const [filter, setFilter] = useState<CustomerFilter>('all');
  const debouncedTerm = useDebouncedValue(term, 250);

  const customers = useCustomers(debouncedTerm);
  const projects = useProjects('all');
  const financeEntries = useFinanceEntries();
  const deleted = useDeletedCustomers();

  const rows = customers.data ?? [];
  const entries = financeEntries.data ?? [];
  const counts = useMemo(() => activeJobCounts(projects.data ?? []), [projects.data]);
  const owingByCustomer = useMemo(() => {
    const receivables = collectReceivables(projects.data ?? [], rows, entries);
    const groups = groupReceivablesByCustomer(receivables.items, rows);
    return new Map(groups.map((g) => [g.customerId, g]));
  }, [projects.data, rows, entries]);

  const owingRows = useMemo(() => rows.filter((c) => owingByCustomer.has(c.id)), [rows, owingByCustomer]);
  const visibleRows = filter === 'owing' ? owingRows : rows;
  const sections = useMemo(() => sectionByInitial(visibleRows), [visibleRows]);

  const searching = debouncedTerm.trim().length > 0;

  function addCustomer() {
    navigate('/customers/new');
  }

  return (
    <Screen contentStyle={{ paddingTop: spacing.lg, gap: spacing.md }} bottomPadding={spacing.xxl}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.md }}>
        <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md }}>
          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: spacing.xxs }}>
            <AppText variant="h1">Customers</AppText>
            <AppText variant="body" color={colors.inkMuted} tabular>
              {customers.isLoading ? 'Loading…' : customerCountLabel(rows.length, debouncedTerm)}
            </AppText>
          </div>
          <Button
            label="Add"
            fullWidth={false}
            icon={<PlusIcon size={16} color={colors.white} />}
            onPress={addCustomer}
            accessibilityHint="Add a new customer"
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
          placeholder="Search name or phone"
          accessibilityLabel="Search customers by name or phone"
        />

        <SegmentedTabs<CustomerFilter>
          accessibilityLabel="Filter customers"
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all', label: 'All', count: rows.length },
            { value: 'owing', label: 'Owing', count: owingRows.length },
          ]}
        />
      </div>

      {customers.isLoading ? (
        <SkeletonList rows={5} />
      ) : customers.isError ? (
        <div style={{ paddingTop: spacing.xl }}>
          <EmptyState
            tone="error"
            icon={<CustomersIcon size={26} color={colors.danger} />}
            title="Could not load customers"
            description={repositoryErrorCopy[toRepositoryError(customers.error).code]}
            actionLabel="Try again"
            onAction={() => void customers.refetch()}
          />
        </div>
      ) : sections.length === 0 ? (
        <div style={{ paddingTop: spacing.xl }}>
          {searching ? (
            <EmptyState
              icon={<CustomersIcon size={26} color={colors.primary} />}
              title="No matches"
              description={`Nothing in your book matches “${debouncedTerm.trim()}”. Try a different name or number.`}
              actionLabel="Add as a customer"
              onAction={addCustomer}
            />
          ) : filter === 'owing' ? (
            <EmptyState
              icon={<CustomersIcon size={26} color={colors.success} />}
              title="No customers owing"
              description="Everyone in your client book is settled up."
              actionLabel="Show all customers"
              onAction={() => setFilter('all')}
            />
          ) : (
            <EmptyState
              icon={<CustomersIcon size={26} color={colors.primary} />}
              title="Your book is empty"
              description="Add your first customer — their measurements stay on file forever."
              actionLabel="Add customer"
              onAction={addCustomer}
            />
          )}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
          {sections.map((section) => (
            <div key={section.title} style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
              <div
                style={{
                  position: 'sticky',
                  top: 0,
                  zIndex: 2,
                  paddingTop: spacing.md,
                  paddingBottom: spacing.xs,
                  backgroundColor: colors.canvas,
                }}
              >
                <AppText variant="micro" color={colors.inkSubtle}>
                  {section.title}
                </AppText>
              </div>
              {section.data.map((item) => {
                const jobCount = counts[item.id] ?? 0;
                const jobText = activeJobLabel(jobCount);
                const debt = owingByCustomer.get(item.id);
                return (
                  <Card
                    key={item.id}
                    accent={debt?.hasDeliveredDebt ? 'danger' : undefined}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: spacing.md,
                      minHeight: layout.rowHeight,
                      paddingTop: spacing.md,
                      paddingBottom: spacing.md,
                    }}
                    onPress={() => navigate(`/customers/${item.id}`)}
                    accessibilityLabel={`Open ${item.fullName}`}
                  >
                    <Avatar name={item.fullName} uri={item.photoUrl} size="md" />
                    <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: spacing.xxs }}>
                      <AppText variant="label" numberOfLines={1}>
                        {item.fullName}
                      </AppText>
                      <AppText variant="caption" color={colors.inkMuted} tabular numberOfLines={1}>
                        {formatPhoneDisplay(item.phoneE164)}
                        {jobText ? (
                          <span style={{ color: colors.primary, fontWeight: 600 }}> · {jobText}</span>
                        ) : null}
                        {debt ? (
                          <span
                            style={{
                              color: debt.hasDeliveredDebt ? colors.danger : colors.warning,
                              fontWeight: 600,
                            }}
                          >
                            {` · ${debt.hasDeliveredDebt ? 'Debtor' : 'Bal'} ${formatNaira(debt.totalBalance)}`}
                          </span>
                        ) : null}
                      </AppText>
                    </div>
                    <ChevronRightIcon size={16} color={colors.inkSubtle} />
                  </Card>
                );
              })}
            </div>
          ))}
        </div>
      )}

      <div style={{ paddingTop: spacing.lg, display: 'flex', flexDirection: 'column', gap: spacing.md, alignItems: 'center' }}>
        {customers.isRefetching && !customers.isLoading ? (
          <AppText variant="caption" color={colors.inkSubtle} center>
            Updating…
          </AppText>
        ) : null}
        {(deleted.data?.length ?? 0) > 0 ? (
          <button
            type="button"
            aria-label={`Recently deleted, ${deleted.data?.length}`}
            onClick={() => navigate('/trash')}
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
            <AppText variant="caption" weight="semiBold" color={colors.inkMuted}>
              Recently deleted ({deleted.data?.length})
            </AppText>
          </button>
        ) : null}
      </div>
    </Screen>
  );
}
