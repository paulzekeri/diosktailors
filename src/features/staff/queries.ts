import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  repo,
  staffKeys,
  toRepositoryError,
  type NewStaffMember,
  type StaffRole,
} from '@/data';

export function useStaffMembers(enabled = true) {
  return useQuery({
    queryKey: staffKeys.list(),
    queryFn: () => repo.staff.list(),
    enabled,
  });
}

export function useCreateStaffMember() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: NewStaffMember) =>
      repo.staff.create(input).catch((e) => {
        throw toRepositoryError(e);
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: staffKeys.list() });
    },
  });
}

export function useUpdateStaffRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ staffId, role }: { staffId: string; role: StaffRole }) =>
      repo.staff.updateRole(staffId, role).catch((e) => {
        throw toRepositoryError(e);
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: staffKeys.list() });
    },
  });
}

export function useToggleStaffActive() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ staffId, active }: { staffId: string; active: boolean }) =>
      repo.staff.toggleActive(staffId, active).catch((e) => {
        throw toRepositoryError(e);
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: staffKeys.list() });
    },
  });
}

export function useRemoveStaffMember() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (staffId: string) =>
      repo.staff.remove(staffId).catch((e) => {
        throw toRepositoryError(e);
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: staffKeys.list() });
    },
  });
}
