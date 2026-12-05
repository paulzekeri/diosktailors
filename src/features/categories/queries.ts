/**
 * Category hooks (R2.2a). One cache entry for the whole catalogue — the picker, the
 * measurement form and the manager read the same list, exactly like `useTemplates`
 * before it. Screens never call the repository directly.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { repo, type Category } from '@/data';
import { categoryKeys } from '@/data/queryKeys';

export function useCategories() {
  return useQuery({ queryKey: categoryKeys.list(), queryFn: () => repo.categories.list() });
}

/** Archived garments arrive in the same list; the picker filters them out. */
export function useLiveCategories() {
  const categories = useCategories();
  return {
    ...categories,
    data: categories.data?.filter((category) => !category.archivedAt),
  };
}

export function useSaveCategory() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (category: Category) => repo.categories.save(category),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: categoryKeys.all });
    },
  });
}

export function useArchiveCategory() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => repo.categories.archive(id),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: categoryKeys.all });
    },
  });
}
