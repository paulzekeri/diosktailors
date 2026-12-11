import { useQuery } from '@tanstack/react-query';

import { repo } from '@/data';
import { systemKeys } from '@/data/queryKeys';

export function useSystemConfig() {
  return useQuery({
    queryKey: systemKeys.config(),
    queryFn: () => repo.system.getConfig(),
  });
}
