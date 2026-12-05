/**
 * Measurement hooks (R2.2). One row per customer + garment: saving again **edits**
 * the row, so every mutation invalidates that customer's garment list and nothing
 * else. Screens never call the repository directly.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { repo, RepositoryError, type NewCategoryMeasurement } from '@/data';
import { customerKeys } from '@/data/queryKeys';

/** Every garment this customer has numbers for, newest first. */
export function useCustomerMeasurements(customerId: string | undefined) {
  return useQuery({
    queryKey: customerKeys.categoryMeasurements(customerId ?? ''),
    enabled: Boolean(customerId),
    queryFn: () => {
      if (!customerId) throw new RepositoryError('not_found');
      return repo.measurements.listByCustomer(customerId);
    },
  });
}

/** One garment's numbers — what the entry form pre-fills from. */
export function useCategoryMeasurement(
  customerId: string | undefined,
  categoryId: string | undefined,
) {
  return useQuery({
    queryKey: [...customerKeys.categoryMeasurements(customerId ?? ''), categoryId ?? ''],
    enabled: Boolean(customerId && categoryId),
    queryFn: () => {
      if (!customerId || !categoryId) throw new RepositoryError('not_found');
      return repo.measurements.get(customerId, categoryId);
    },
  });
}

/** Upsert: saving the same garment twice corrects it instead of adding a version. */
export function useSaveCategoryMeasurement() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: NewCategoryMeasurement) => repo.measurements.save(input),
    onSuccess: (measurement) => {
      void client.invalidateQueries({
        queryKey: customerKeys.categoryMeasurements(measurement.customerId),
      });
    },
  });
}

export function useRemoveCategoryMeasurement(customerId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (categoryId: string) => repo.measurements.remove(customerId, categoryId),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: customerKeys.categoryMeasurements(customerId) });
    },
  });
}
