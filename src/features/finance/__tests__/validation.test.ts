import { describe, expect, it } from 'vitest';

import { parseCurrencyInput, validateFinanceForm, validatePaymentSheet } from '../validation';

describe('finance validation', () => {
  it('parses formatted Naira amounts cleanly', () => {
    expect(parseCurrencyInput('₦85,000')).toBe(85000);
    expect(parseCurrencyInput('12500')).toBe(12500);
    expect(parseCurrencyInput('')).toBeNull();
    expect(Number.isNaN(parseCurrencyInput('abc'))).toBe(true);
  });

  it('validates daily expense and item-sale entries', () => {
    const ok = validateFinanceForm({
      type: 'expense',
      source: 'outside_work',
      title: 'Outside weaving for Kaftan',
      amount: '5,500',
      entryDate: '2026-12-04',
      projectId: 'prj_3',
      notes: '',
    });
    expect(ok.success).toBe(true);
    if (ok.success) {
      expect(ok.data.amount).toBe(5500);
      expect(ok.data.projectId).toBe('prj_3');
    }

    const bad = validateFinanceForm({
      type: 'income',
      source: 'item_sale',
      title: ' ',
      amount: '0',
      entryDate: '2026-02-30',
      projectId: '',
      notes: '',
    });
    expect(bad.success).toBe(false);
    if (!bad.success) {
      expect(bad.errors.title).toBeDefined();
      expect(bad.errors.entryDate).toBe('That date does not exist');
    }
  });

  it('validates payment sheet with either price or payment', () => {
    const ok = validatePaymentSheet({
      amountCharged: '120000',
      paymentAmount: '50000',
      entryDate: '2026-12-05',
      notes: 'Transfer',
    });
    expect(ok.success).toBe(true);
    if (ok.success) {
      expect(ok.data.amountCharged).toBe(120000);
      expect(ok.data.paymentAmount).toBe(50000);
    }

    const empty = validatePaymentSheet({
      amountCharged: '',
      paymentAmount: '',
      entryDate: '2026-12-05',
      notes: '',
    });
    expect(empty.success).toBe(false);
  });
});
