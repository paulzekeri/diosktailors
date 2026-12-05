import type { WhatsAppTemplateKey } from './types';

/**
 * The six messages a tailor actually sends, with the tokens the editor offers.
 *
 * Domain-level (like `templates.ts`) because the mock seeds them, the onboarding
 * flow writes them, and P8's reminder engine renders them — none of which may
 * reach into a feature folder for the copy. `{{token}}` substitution lives in
 * `features/whatsapp/templates.ts`; the bodies live here.
 */

export interface WhatsAppTemplateDefault {
  key: WhatsAppTemplateKey;
  label: string;
  /** Shown under the label in the editor — when this message is sent. */
  description: string;
  body: string;
}

export const WHATSAPP_TOKENS = [
  'customer',
  'project',
  'date',
  'business',
  'category',
  'gender',
  'fields',
] as const;

export type WhatsAppToken = (typeof WHATSAPP_TOKENS)[number];

export const WHATSAPP_TOKEN_HELP: Record<WhatsAppToken, string> = {
  customer: 'the customer’s first name',
  project: 'the job name',
  date: 'the delivery or appointment date',
  business: 'your business name',
  category: 'the garment being measured',
  gender: 'who the garment is for',
  fields: 'the measurements themselves',
};

export const DEFAULT_WHATSAPP_TEMPLATES: ReadonlyArray<WhatsAppTemplateDefault> = [
  {
    key: 'order_received',
    label: 'Order received',
    description: 'Sent when you log a new job',
    body: 'Hello {{customer}}! I have received your order for {{project}}. Expected delivery is {{date}}. — {{business}}',
  },
  {
    key: 'ready_for_pickup',
    label: 'Ready for pickup',
    description: 'When the job is completed',
    body: 'Hello {{customer}}! Your {{project}} is ready for pickup. — {{business}}',
  },
  {
    key: 'delivery_reminder',
    label: 'Delivery reminder',
    description: 'A day before the delivery date',
    body: 'Hello {{customer}}, a reminder that {{project}} is due {{date}}. See you then! — {{business}}',
  },
  {
    key: 'measurement_reminder',
    label: 'Measurement reminder',
    description: 'Before a fitting or a new order',
    body: 'Hello {{customer}}! Please come in for your measurements for {{project}} on {{date}}. — {{business}}',
  },
  {
    key: 'measurement_share',
    label: 'Share measurements',
    description: 'Sending a customer’s numbers to a colleague',
    body: '{{customer}} — {{category}} ({{gender}}), {{date}}:\n{{fields}}\n— {{business}}',
  },
  {
    key: 'birthday',
    label: 'Birthday',
    description: 'On the customer’s birthday',
    body: 'Happy birthday {{customer}}! Wishing you a beautiful year ahead. — {{business}}',
  },
  {
    key: 'anniversary',
    label: 'Anniversary',
    description: 'On the customer’s anniversary',
    body: 'Happy anniversary {{customer}}! Wishing you many more happy years together. — {{business}}',
  },
];

export function defaultWhatsAppTemplate(key: WhatsAppTemplateKey): WhatsAppTemplateDefault {
  return DEFAULT_WHATSAPP_TEMPLATES.find((template) => template.key === key) ?? DEFAULT_WHATSAPP_TEMPLATES[0];
}
