/** WhatsApp message hooks — the editor and P8's send sheet share this cache. */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { repo, type WhatsAppTemplate } from '@/data';
import { whatsappKeys } from '@/data/queryKeys';

export function useWhatsAppTemplates() {
  return useQuery({ queryKey: whatsappKeys.list(), queryFn: () => repo.whatsapp.list() });
}

export function useSaveWhatsAppTemplate() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (template: WhatsAppTemplate) => repo.whatsapp.save(template),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: whatsappKeys.all });
    },
  });
}
