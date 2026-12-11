import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { repo, type NewStyleCatalogItem, type StyleCatalogItem } from '@/data';
import { catalogKeys } from '@/data/queryKeys';

export function useStyleCatalog() {
  return useQuery({
    queryKey: catalogKeys.list(),
    queryFn: () => repo.catalog.list(),
  });
}

export function useCreateStyleItem() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: NewStyleCatalogItem) => repo.catalog.create(input),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: catalogKeys.all });
    },
  });
}

export function useUpdateStyleItem() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<StyleCatalogItem> }) =>
      repo.catalog.update(id, patch),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: catalogKeys.all });
    },
  });
}

export function useRemoveStyleItem() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => repo.catalog.remove(id),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: catalogKeys.all });
    },
  });
}
