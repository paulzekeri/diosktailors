/**
 * Settings data hooks — business profile, preferences, referral list and the
 * danger-zone account actions. Screens read cache from here, never `repo`.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { repo, type BusinessSettings, type BusinessProfile } from '@/data';
import { businessKeys, referralKeys, settingsKeys } from '@/data/queryKeys';

export function useBusiness() {
  return useQuery({ queryKey: businessKeys.detail(), queryFn: () => repo.business.get() });
}

export function useSaveBusiness() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (patch: Partial<BusinessProfile>) => repo.business.save(patch),
    onSuccess: (business) => {
      client.setQueryData(businessKeys.detail(), business);
      void client.invalidateQueries({ queryKey: businessKeys.all });
    },
  });
}

export function useBusinessSettings(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: settingsKeys.detail(),
    queryFn: () => repo.settings.get(),
    enabled: options?.enabled ?? true,
  });
}

export function useSaveBusinessSettings() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (patch: Partial<BusinessSettings>) => repo.settings.save(patch),
    onSuccess: (settings) => {
      client.setQueryData(settingsKeys.detail(), settings);
      void client.invalidateQueries({ queryKey: settingsKeys.all });
    },
  });
}

export function useReferrals() {
  return useQuery({ queryKey: referralKeys.list(), queryFn: () => repo.referrals.list() });
}

export function useRequestAccountDeletion() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => repo.account.requestDeletion(),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: settingsKeys.all });
    },
  });
}

export function useCancelAccountDeletion() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => repo.account.cancelDeletion(),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: settingsKeys.all });
    },
  });
}
