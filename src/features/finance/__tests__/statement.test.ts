import { describe, expect, it } from 'vitest';

import type { BusinessProfile, Customer, FinanceEntry, Project } from '@/data';

import { createStatementPdfDocument, formatPdfNaira } from '../pdfStatement';
import {
  buildStatementFileName,
  buildStatementPresetRange,
  filterEntriesByDateRange,
  isValidStatementRange,
  summarizeDateRangeFinance,
} from '../statement';

function makeEntry(overrides: Partial<FinanceEntry>): FinanceEntry {
  return {
    id: 'fin_1',
    businessId: 'biz_1',
    type: 'income',
    source: 'job_payment',
    title: 'Part payment',
    amount: 15_000,
    entryDate: '2026-12-05',
    createdAt: '2026-12-05T10:00:00.000Z',
    updatedAt: '2026-12-05T10:00:00.000Z',
    ...overrides,
  };
}

describe('date-range statement filtering and summary', () => {
  const entries: FinanceEntry[] = [
    makeEntry({ id: 'e1', type: 'income', source: 'job_payment', amount: 80_000, entryDate: '2026-11-28' }),
    makeEntry({ id: 'e2', type: 'expense', source: 'general', title: 'Fuel', amount: 12_000, entryDate: '2026-12-01' }),
    makeEntry({ id: 'e3', type: 'income', source: 'other_income', title: 'Sold lining', amount: 6_500, entryDate: '2026-12-03' }),
    makeEntry({ id: 'e4', type: 'income', source: 'job_payment', title: 'Balance', amount: 45_000, entryDate: '2026-12-06' }),
    makeEntry({ id: 'e5', type: 'expense', source: 'general', title: 'Light bill', amount: 15_000, entryDate: '2026-12-10' }),
  ];

  it('validates real ISO ranges and rejects inverted dates', () => {
    expect(isValidStatementRange('2026-12-01', '2026-12-06')).toBe(true);
    expect(isValidStatementRange('2026-12-06', '2026-12-06')).toBe(true);
    expect(isValidStatementRange('2026-12-10', '2026-12-01')).toBe(false);
    expect(isValidStatementRange('2026-02-30', '2026-03-01')).toBe(false);
  });

  it('filters inclusive date bounds and sorts chronologically oldest first', () => {
    const filtered = filterEntriesByDateRange(entries, {
      fromDate: '2026-12-01',
      toDate: '2026-12-06',
      filter: 'all',
    });
    expect(filtered.map((row) => row.id)).toEqual(['e2', 'e3', 'e4']);
  });

  it('supports income-only and expenses-only statement filters', () => {
    const incomeSummary = summarizeDateRangeFinance(entries, {
      fromDate: '2026-12-01',
      toDate: '2026-12-10',
      filter: 'income',
    });
    expect(incomeSummary.totalIncome).toBe(51_500);
    expect(incomeSummary.totalExpenses).toBe(0);
    expect(incomeSummary.incomeCount).toBe(2);
    expect(incomeSummary.verdict).toBe('profit');

    const expenseSummary = summarizeDateRangeFinance(entries, {
      fromDate: '2026-12-01',
      toDate: '2026-12-10',
      filter: 'expenses',
    });
    expect(expenseSummary.totalIncome).toBe(0);
    expect(expenseSummary.totalExpenses).toBe(27_000);
    expect(expenseSummary.netProfit).toBe(-27_000);
    expect(expenseSummary.verdict).toBe('loss');
  });

  it('computes accurate preset ranges', () => {
    expect(buildStatementPresetRange('this_month', entries, '2026-12', '2026-12-06')).toEqual({
      fromDate: '2026-12-01',
      toDate: '2026-12-06',
    });
    expect(buildStatementPresetRange('last_month', entries, '2026-12', '2026-12-06')).toEqual({
      fromDate: '2026-11-01',
      toDate: '2026-11-30',
    });
    expect(buildStatementPresetRange('last_30_days', entries, '2026-12', '2026-12-06')).toEqual({
      fromDate: '2026-11-07',
      toDate: '2026-12-06',
    });
    expect(buildStatementPresetRange('all_time', entries, '2026-12', '2026-12-06')).toEqual({
      fromDate: '2026-11-28',
      toDate: '2026-12-10',
    });
  });

  it('generates a clean filename and valid PDF bytes', () => {
    const summary = summarizeDateRangeFinance(entries, {
      fromDate: '2026-12-01',
      toDate: '2026-12-10',
      filter: 'all',
    });
    const business: BusinessProfile = {
      id: 'biz_1',
      userId: 'usr_1',
      businessName: 'Adaeze Couture Studio',
      whatsappNumber: '+2348031234567',
      email: 'adaeze@example.com',
      address: '14 Admiralty Way, Lekki',
      socialMedia: {},
      preferredUnit: 'inches',
      referralCode: 'ADAEZE',
      timezone: 'Africa/Lagos',
      createdAt: '',
      updatedAt: '',
    };
    const customers: Customer[] = [
      { id: 'c1', businessId: 'biz_1', fullName: 'Chidinma Okafor', phoneE164: '+2348031111111', createdAt: '', updatedAt: '' },
    ];
    const projects: Project[] = [
      {
        id: 'p1',
        businessId: 'biz_1',
        customerId: 'c1',
        name: 'Bridal Reception Gown',
        status: 'in_progress',
        orderReceivedAt: '2026-12-01',
        expectedDeliveryAt: '2026-12-20',
        amountCharged: 150_000,
        attachments: [],
        createdAt: '',
        updatedAt: '',
      },
    ];

    expect(buildStatementFileName(business.businessName, '2026-12-01', '2026-12-10')).toBe(
      'Adaeze-Couture-Studio-Statement-2026-12-01-to-2026-12-10.pdf',
    );
    expect(formatPdfNaira(45_000)).toBe('NGN 45,000');

    const { doc, filename } = createStatementPdfDocument({
      summary,
      business,
      customers,
      projects,
      includeReceivables: true,
      receivables: [{ project: projects[0], customerName: 'Chidinma Okafor', charged: 150_000, paid: 45_000, balance: 105_000, isDebtor: false }],
      generatedOn: '2026-12-06',
    });
    expect(filename).toContain('.pdf');
    const bytes = new Uint8Array(doc.output('arraybuffer'));
    const header = String.fromCharCode(...bytes.slice(0, 5));
    expect(header).toBe('%PDF-');
  });
});
