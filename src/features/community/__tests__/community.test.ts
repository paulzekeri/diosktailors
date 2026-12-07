import { describe, expect, it } from 'vitest';

import { createSeedDatabase } from '@/data/mock/seed';

import {
  formatInviteWhatsAppMessage,
  validateCreateCommunity,
  validatePinNotice,
} from '../validation';

describe('community validation and seed data', () => {
  it('validates new community creation fields', () => {
    const invalid = validateCreateCommunity({
      name: 'Ik',
      area: '',
      purpose: 'cooperative',
      joinMode: 'open',
      description: 'Hi',
    });
    expect(invalid.success).toBe(false);
    if (!invalid.success) {
      expect(invalid.errors.name).toBeDefined();
      expect(invalid.errors.area).toBeDefined();
      expect(invalid.errors.description).toBeDefined();
    }

    const valid = validateCreateCommunity({
      name: '  Ikorodu Tailors Cooperative ',
      area: 'Ikorodu, Lagos',
      purpose: 'cooperative',
      joinMode: 'open',
      description: 'Cooperative for MSME equipment loans and wholesale bulk buys.',
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.name).toBe('Ikorodu Tailors Cooperative');
    }
  });

  it('validates pinned cooperative and loan notices', () => {
    const invalid = validatePinNotice({ title: 'No', body: 'ok', tag: 'loan' });
    expect(invalid.success).toBe(false);

    const valid = validatePinNotice({
      title: 'BOI Loan Application Checklist',
      body: 'Bring NIN, studio name, and 3-month income/expense PDF statement.',
      tag: 'loan',
    });
    expect(valid.success).toBe(true);
  });

  it('formats shareable WhatsApp community invite copy with invite code', () => {
    const text = formatInviteWhatsAppMessage({
      communityName: 'Ikorodu Tailors Cooperative',
      area: 'Ikorodu, Lagos',
      inviteCode: 'IKD-COOP',
      senderStudio: 'Adaeze Couture',
    });
    expect(text).toContain('Adaeze Couture');
    expect(text).toContain('Ikorodu Tailors Cooperative');
    expect(text).toContain('IKD-COOP');
  });

  it('seeds communities, loan notices, opt-in directory tailors, and pending invite', () => {
    const db = createSeedDatabase();
    expect(db.communities.some((c) => c.id === 'com_ikorodu_coop')).toBe(true);
    expect(db.communities.some((c) => c.purpose === 'official' && c.pinnedNotice?.tag === 'loan')).toBe(true);
    expect(db.communityDirectory.length).toBeGreaterThanOrEqual(5);
    expect(db.communityInvites.some((i) => i.invitedBusinessId === 'biz_adaeze')).toBe(true);
  });
});
