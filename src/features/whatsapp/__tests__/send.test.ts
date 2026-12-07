import { describe, expect, it } from 'vitest';

import { DEFAULT_WHATSAPP_TEMPLATES } from '@/data';
import type { DueItem } from '@/features/due/engine';

import { composeWhatsAppMessage, templateKeyForKind, templateValuesFor, whatsappLinkFor } from '../send';

function due(overrides: Partial<DueItem> = {}): DueItem {
  return {
    id: 'delivery_prj_1',
    kind: 'delivery',
    customerId: 'cus_1',
    customerName: 'Adaeze Okafor',
    projectId: 'prj_1',
    projectName: 'Wedding gown',
    dueOn: '2026-12-12',
    daysUntil: 3,
    group: 'week',
    phoneE164: '+2348031234567',
    ...overrides,
  };
}

const bodyFor = (key: string) => DEFAULT_WHATSAPP_TEMPLATES.find((template) => template.key === key)?.body ?? '';

describe('templateKeyForKind', () => {
  it('maps every due kind to one of the saved messages', () => {
    expect(templateKeyForKind('start')).toBe('order_received');
    expect(templateKeyForKind('delivery')).toBe('delivery_reminder');
    expect(templateKeyForKind('follow_up')).toBe('ready_for_pickup');
    expect(templateKeyForKind('birthday')).toBe('birthday');
    expect(templateKeyForKind('anniversary')).toBe('anniversary');
  });
});

describe('templateValuesFor', () => {
  it('uses the first name, the job, the short date and the business', () => {
    expect(templateValuesFor(due(), 'Adaeze Couture')).toEqual({
      customer: 'Adaeze',
      project: 'Wedding gown',
      date: '12 Dec',
      business: 'Adaeze Couture',
    });
  });

  it('leaves the project empty for a celebration', () => {
    const values = templateValuesFor(
      due({ kind: 'birthday', projectId: undefined, projectName: undefined, dueOn: '2026-11-26' }),
      'Adaeze Couture',
    );
    expect(values.project).toBe('');
    expect(values.date).toBe('26 Nov');
  });
});

describe('composeWhatsAppMessage', () => {
  it('renders the delivery reminder with no tokens left', () => {
    const message = composeWhatsAppMessage(bodyFor('delivery_reminder'), due(), 'Adaeze Couture');
    expect(message).toBe(
      'Hello Adaeze, a reminder that Wedding gown is due 12 Dec. See you then! — Adaeze Couture',
    );
    expect(message).not.toContain('{{');
  });

  it('renders a birthday greeting that never mentions the job', () => {
    const message = composeWhatsAppMessage(
      bodyFor('birthday'),
      due({ kind: 'birthday', projectId: undefined, projectName: undefined, dueOn: '2026-11-26' }),
      'Adaeze Couture',
    );
    expect(message).toBe('Happy birthday Adaeze! Wishing you a beautiful year ahead. — Adaeze Couture');
  });

  it('uses the pickup message for a completed job', () => {
    const message = composeWhatsAppMessage(
      bodyFor('ready_for_pickup'),
      due({ kind: 'follow_up' }),
      'Adaeze Couture',
    );
    expect(message).toBe('Hello Adaeze! Your Wedding gown is ready for pickup. — Adaeze Couture');
  });
});

describe('whatsappLinkFor', () => {
  it('builds a wa.me link with digits only and an encoded message', () => {
    const link = whatsappLinkFor(due(), bodyFor('delivery_reminder'), 'Adaeze Couture');
    expect(link).toBe(
      `https://wa.me/2348031234567?text=${encodeURIComponent(
        'Hello Adaeze, a reminder that Wedding gown is due 12 Dec. See you then! — Adaeze Couture',
      )}`,
    );
    expect(link).not.toContain('+234');
    expect(link).not.toContain(' ');
  });

  it('returns null without a phone number', () => {
    expect(whatsappLinkFor(due({ phoneE164: '' }), bodyFor('delivery_reminder'), 'Adaeze Couture')).toBeNull();
  });
});
