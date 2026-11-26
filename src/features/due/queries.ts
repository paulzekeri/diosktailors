import { useMemo } from 'react';

import { useCustomers } from '@/features/customers/queries';
import { useProjects } from '@/features/projects/queries';
import { useBusiness } from '@/features/settings/queries';
import { todayInZone } from '@/lib/timeZone';

import { buildDueItems, groupDueItems, type DueGroup, type DueItem } from './engine';

/**
 * Screen-facing due data. Built from the existing customer/project caches, so
 * every customer or project mutation that already invalidates those lists
 * refreshes the Due tab, Home card and notification schedule for free.
 */
export function useDueItems(windowDays = 7) {
  const business = useBusiness();
  const customers = useCustomers('');
  const projects = useProjects('all');

  const timeZone = business.data?.timezone ?? 'Africa/Lagos';
  /** Only changes at the studio's midnight, so the memo stays stable. */
  const today = todayInZone(timeZone);

  const items = useMemo(
    () =>
      buildDueItems({
        projects: projects.data ?? [],
        customers: customers.data ?? [],
        today,
        windowDays,
      }),
    [projects.data, customers.data, today, windowDays],
  );

  const groups: Record<DueGroup, DueItem[]> = useMemo(() => groupDueItems(items), [items]);

  return {
    items,
    groups,
    today,
    timeZone,
    isLoading: business.isLoading || customers.isLoading || projects.isLoading,
    isError: business.isError || customers.isError || projects.isError,
    error: business.error ?? customers.error ?? projects.error,
    refetch: () => {
      void business.refetch();
      void customers.refetch();
      void projects.refetch();
    },
  };
}
