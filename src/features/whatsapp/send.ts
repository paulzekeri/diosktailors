import type { WhatsAppTemplateKey } from '@/data';
import { formatShortDate } from '@/lib/date';
import { whatsappUrl } from '@/lib/phone';
import type { DueItem, DueKind } from '@/features/due/engine';

import { renderTemplate, type TemplateValues } from './templates';

/**
 * Turning a due item into a WhatsApp message.
 *
 * The business's own six saved templates are used, so editing "Delivery
 * reminder" in Settings changes what every delivery nudge says. Messages are
 * previewed before sending (see `WhatsAppSheet`) and open `wa.me` in the
 * customer's chat — from the tailor's own number.
 */

export function templateKeyForKind(kind: DueKind): WhatsAppTemplateKey {
  switch (kind) {
    case 'start':
      return 'order_received';
    case 'delivery':
      return 'delivery_reminder';
    case 'follow_up':
      return 'ready_for_pickup';
    case 'birthday':
      return 'birthday';
    case 'anniversary':
      return 'anniversary';
  }
}

export function templateValuesFor(item: DueItem, businessName: string): TemplateValues {
  const firstName = item.customerName.trim().split(/\s+/)[0] ?? '';
  return {
    customer: firstName,
    project: item.projectName ?? '',
    date: formatShortDate(item.dueOn),
    business: businessName,
  };
}

export function composeWhatsAppMessage(body: string, item: DueItem, businessName: string): string {
  return renderTemplate(body, templateValuesFor(item, businessName)).trim();
}

/** `null` when the customer has no usable number. */
export function whatsappLinkFor(item: DueItem, body: string, businessName: string): string | null {
  return whatsappUrl(item.phoneE164, composeWhatsAppMessage(body, item, businessName));
}
