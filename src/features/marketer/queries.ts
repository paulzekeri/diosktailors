import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  marketerKeys,
  repo,
  toRepositoryError,
  type MarketerProfile,
  type NewPayoutRequest,
} from '@/data';

export function useMarketerProfile() {
  return useQuery({
    queryKey: marketerKeys.profile(),
    queryFn: () => repo.marketer.getProfile(),
  });
}

export function useMarketerReferrals() {
  return useQuery({
    queryKey: marketerKeys.referrals(),
    queryFn: () => repo.marketer.listReferrals(),
  });
}

export function useMarketerPayouts() {
  return useQuery({
    queryKey: marketerKeys.payouts(),
    queryFn: () => repo.marketer.listPayouts(),
  });
}

export function useUpdateMarketerProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (patch: Partial<MarketerProfile>) =>
      repo.marketer.updateProfile(patch).catch((e) => {
        throw toRepositoryError(e);
      }),
    onSuccess: (updated) => {
      qc.setQueryData(marketerKeys.profile(), updated);
    },
  });
}

export function useRequestMarketerPayout() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: NewPayoutRequest) =>
      repo.marketer.requestPayout(input).catch((e) => {
        throw toRepositoryError(e);
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: marketerKeys.all });
    },
  });
}
