/**
 * Measurement data hooks. Versioning is append-only: saving always creates a
 * new version, so screens never patch a measurement in place.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { repo, RepositoryError, type NewCategoryMeasurement, type NewMeasurement } from '@/data';
import { customerKeys } from '@/data/queryKeys';

export function useMeasurementVersions(customerId: string | undefined) {
  return useQuery({
    queryKey: customerKeys.measurements(customerId ?? ''),
    enabled: Boolean(customerId),
    queryFn: () => {
      if (!customerId) throw new RepositoryError('not_found');
      return repo.measurements.listVersions(customerId);
    },
  });
}

export function useCurrentMeasurement(customerId: string | undefined) {
  return useQuery({
    queryKey: customerKeys.currentMeasurement(customerId ?? ''),
    enabled: Boolean(customerId),
    queryFn: () => {
      if (!customerId) throw new RepositoryError('not_found');
      return repo.measurements.current(customerId);
    },
  });
}

/** "Save new version" — invalidates the whole version list for that customer. */
export function useSaveMeasurementVersion() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: NewMeasurement) => repo.measurements.saveVersion(input),
    onSuccess: (measurement) => {
      void client.invalidateQueries({ queryKey: customerKeys.measurements(measurement.customerId) });
    },
  });
}

/** "Revert to v2" marks the old version current — it does not delete anything. */
export function useSetCurrentMeasurement(customerId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (measurementId: string) => repo.measurements.setCurrent(customerId, measurementId),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: customerKeys.measurements(customerId) });
    },
  });
}

/* ------------------------------------------------------------- R2.2 hooks */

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
