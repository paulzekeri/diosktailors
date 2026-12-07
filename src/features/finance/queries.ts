import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';

import {
  customerKeys,
  financeKeys,
  projectKeys,
  reminderKeys,
  repo,
  type FinanceEntry,
  type NewFinanceEntry,
} from '@/data';

function invalidateFinance(client: QueryClient, projectId?: string, customerId?: string) {
  void client.invalidateQueries({ queryKey: financeKeys.all });
  void client.invalidateQueries({ queryKey: projectKeys.all });
  void client.invalidateQueries({ queryKey: reminderKeys.all });
  if (projectId) void client.invalidateQueries({ queryKey: projectKeys.detail(projectId) });
  if (customerId) void client.invalidateQueries({ queryKey: projectKeys.byCustomer(customerId) });
  void client.invalidateQueries({ queryKey: customerKeys.all });
}

export function useFinanceEntries() {
  return useQuery({
    queryKey: financeKeys.list(),
    queryFn: () => repo.finance.list(),
  });
}

export function useCreateFinanceEntry() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: NewFinanceEntry) => repo.finance.create(input),
    onSuccess: (created) => invalidateFinance(client, created.projectId, created.customerId),
  });
}

export function useUpdateFinanceEntry() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<FinanceEntry> }) => repo.finance.update(id, patch),
    onSuccess: (updated) => invalidateFinance(client, updated.projectId, updated.customerId),
  });
}

export function useDeleteFinanceEntry() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => repo.finance.remove(id),
    onSuccess: () => invalidateFinance(client),
  });
}

export function useRecordProjectPayment() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      projectId: string;
      amount: number;
      entryDate: string;
      amountCharged?: number;
      notes?: string;
      payments?: Array<{ amount: number; entryDate: string; notes?: string }>;
      markDelivered?: boolean;
    }) => repo.finance.recordProjectPayment(input),
    onSuccess: (result) => {
      client.setQueryData(projectKeys.detail(result.project.id), result.project);
      invalidateFinance(client, result.project.id, result.project.customerId);
    },
  });
}
