import { describe, expect, it } from 'vitest';

import type { Customer, FinanceEntry, Project } from '@/data';

import {
  buildDebtorReminderMessage,
  collectReceivables,
  groupEntriesByDay,
  groupReceivablesByCustomer,
  projectPaymentSummary,
  shiftMonthKey,
  summarizeMonthFinance,
} from '../summary';

function makeEntry(overrides: Partial<FinanceEntry>): FinanceEntry {
  return {
    id: 'fin_1',
    businessId: 'biz_1',
    type: 'income',
    source: 'job_payment',
    title: 'Part payment',
    amount: 10_000,
    entryDate: '2026-12-05',
    createdAt: '2026-12-05T10:00:00.000Z',
    updatedAt: '2026-12-05T10:00:00.000Z',
    ...overrides,
  };
}

describe('projectPaymentSummary', () => {
  const entries: FinanceEntry[] = [
    makeEntry({ id: '1', projectId: 'prj_1', amount: 70_000 }),
    makeEntry({ id: '2', projectId: 'prj_2', amount: 25_000 }),
    makeEntry({ id: '3', projectId: 'prj_2', amount: 20_000 }),
    makeEntry({ id: '4', projectId: 'prj_1', type: 'expense', source: 'materials', amount: 14_500 }),
  ];

  it('tracks partial payments, remaining balance, and job expenses', () => {
    const summary = projectPaymentSummary({ id: 'prj_1', amountCharged: 120_000 }, entries);
    expect(summary).toEqual({
      charged: 120_000,
      paid: 70_000,
      balance: 50_000,
      overpaid: 0,
      expenses: 14_500,
      status: 'partial',
    });
  });

  it('marks fully paid jobs with zero balance', () => {
    const summary = projectPaymentSummary({ id: 'prj_2', amountCharged: 45_000 }, entries);
    expect(summary.status).toBe('paid');
    expect(summary.balance).toBe(0);
    expect(summary.paid).toBe(45_000);
  });

  it('handles unpriced jobs cleanly', () => {
    const summary = projectPaymentSummary({ id: 'prj_9' }, entries);
    expect(summary.status).toBe('unpriced');
    expect(summary.balance).toBe(0);
  });
});

describe('summarizeMonthFinance', () => {
  const entries: FinanceEntry[] = [
    makeEntry({ id: '1', type: 'income', source: 'job_payment', amount: 100_000, entryDate: '2026-12-01' }),
    makeEntry({ id: '2', type: 'income', source: 'item_sale', amount: 5_000, entryDate: '2026-12-03' }),
    makeEntry({ id: '3', type: 'expense', source: 'materials', amount: 18_000, entryDate: '2026-12-02' }),
    makeEntry({ id: '4', type: 'expense', source: 'outside_work', amount: 7_000, entryDate: '2026-12-04' }),
    makeEntry({ id: '5', type: 'expense', source: 'operations', amount: 10_000, entryDate: '2026-12-05' }),
    makeEntry({ id: '6', type: 'income', source: 'job_payment', amount: 30_000, entryDate: '2026-11-20' }),
    makeEntry({ id: '7', type: 'expense', source: 'materials', amount: 50_000, entryDate: '2026-11-21' }),
  ];

  it('computes profit for a profitable month across job income and sold items', () => {
    const dec = summarizeMonthFinance(entries, '2026-12');
    expect(dec.totalIncome).toBe(105_000);
    expect(dec.jobIncome).toBe(100_000);
    expect(dec.itemSalesIncome).toBe(5_000);
    expect(dec.totalExpenses).toBe(35_000);
    expect(dec.materialsExpense).toBe(18_000);
    expect(dec.outsideWorkExpense).toBe(7_000);
    expect(dec.operationsExpense).toBe(10_000);
    expect(dec.netProfit).toBe(70_000);
    expect(dec.verdict).toBe('profit');
  });

  it('computes loss when expenses exceed income in a month', () => {
    const nov = summarizeMonthFinance(entries, '2026-11');
    expect(nov.netProfit).toBe(-20_000);
    expect(nov.verdict).toBe('loss');
  });
});

describe('collectReceivables and month helpers', () => {
  it('collects unpaid balances excluding archived jobs', () => {
    const projects: Project[] = [
      {
        id: 'p1',
        businessId: 'b1',
        customerId: 'c1',
        name: 'Gown',
        status: 'in_progress',
        orderReceivedAt: '2026-12-01',
        expectedDeliveryAt: '2026-12-10',
        amountCharged: 80_000,
        attachments: [],
        createdAt: '',
        updatedAt: '',
      },
      {
        id: 'p2',
        businessId: 'b1',
        customerId: 'c1',
        name: 'Old Dress',
        status: 'archived',
        orderReceivedAt: '2026-10-01',
        expectedDeliveryAt: '2026-10-10',
        amountCharged: 40_000,
        attachments: [],
        createdAt: '',
        updatedAt: '',
      },
    ];
    const customers: Customer[] = [
      { id: 'c1', businessId: 'b1', fullName: 'Ada', phoneE164: '+2348030000000', createdAt: '', updatedAt: '' },
    ];
    const entries: FinanceEntry[] = [makeEntry({ projectId: 'p1', amount: 30_000 })];

    const result = collectReceivables(projects, customers, entries);
    expect(result.items).toHaveLength(1);
    expect(result.items[0].balance).toBe(50_000);
    expect(result.totalReceivable).toBe(50_000);
  });

  it('flags delivered jobs with remaining balance as debtors sorted first', () => {
    const projects: Project[] = [
      {
        id: 'p_open',
        businessId: 'b1',
        customerId: 'c1',
        name: 'Kaftan',
        status: 'in_progress',
        orderReceivedAt: '2026-12-01',
        expectedDeliveryAt: '2026-12-10',
        amountCharged: 90_000,
        attachments: [],
        createdAt: '',
        updatedAt: '',
      },
      {
        id: 'p_debtor',
        businessId: 'b1',
        customerId: 'c2',
        name: 'Bridal Reception Dress',
        status: 'delivered',
        orderReceivedAt: '2026-11-20',
        expectedDeliveryAt: '2026-12-02',
        amountCharged: 100_000,
        attachments: [],
        createdAt: '',
        updatedAt: '',
      },
      {
        id: 'p_paid',
        businessId: 'b1',
        customerId: 'c2',
        name: 'Aso Oke',
        status: 'delivered',
        orderReceivedAt: '2026-11-10',
        expectedDeliveryAt: '2026-11-25',
        amountCharged: 60_000,
        attachments: [],
        createdAt: '',
        updatedAt: '',
      },
    ];
    const customers: Customer[] = [
      { id: 'c1', businessId: 'b1', fullName: 'Tunde', phoneE164: '+2348030000001', createdAt: '', updatedAt: '' },
      { id: 'c2', businessId: 'b1', fullName: 'Bisi', phoneE164: '+2348030000002', createdAt: '', updatedAt: '' },
    ];
    const entries: FinanceEntry[] = [
      makeEntry({ id: 'e1', projectId: 'p_open', amount: 30_000 }),
      makeEntry({ id: 'e2', projectId: 'p_debtor', amount: 75_000 }),
      makeEntry({ id: 'e3', projectId: 'p_paid', amount: 60_000 }),
    ];

    const result = collectReceivables(projects, customers, entries);
    expect(result.items).toHaveLength(2);
    expect(result.items[0].project.id).toBe('p_debtor');
    expect(result.items[0].isDebtor).toBe(true);
    expect(result.debtors).toHaveLength(1);
    expect(result.totalDebtorBalance).toBe(25_000);
    expect(result.totalReceivable).toBe(85_000);
  });

  it('shifts month keys cleanly across year boundaries', () => {
    expect(shiftMonthKey('2026-01', -1)).toBe('2025-12');
    expect(shiftMonthKey('2026-12', 1)).toBe('2027-01');
  });

  it('groups daily cashbook entries with daily net', () => {
    const groups = groupEntriesByDay([
      makeEntry({ id: '1', type: 'income', amount: 40_000, entryDate: '2026-12-04' }),
      makeEntry({ id: '2', type: 'expense', source: 'materials', amount: 12_000, entryDate: '2026-12-04' }),
    ]);
    expect(groups).toHaveLength(1);
    expect(groups[0].net).toBe(28_000);
  });

  it('groups unpaid jobs by customer with delivered debtors sorted first and formats reminder', () => {
    const projects: Project[] = [
      {
        id: 'p_open_1',
        businessId: 'b1',
        customerId: 'c1',
        name: 'Kaftan',
        status: 'in_progress',
        orderReceivedAt: '2026-12-01',
        expectedDeliveryAt: '2026-12-10',
        amountCharged: 120_000,
        attachments: [],
        createdAt: '',
        updatedAt: '',
      },
      {
        id: 'p_del_1',
        businessId: 'b1',
        customerId: 'c2',
        name: 'Reception Gown',
        status: 'delivered',
        orderReceivedAt: '2026-11-15',
        expectedDeliveryAt: '2026-11-30',
        amountCharged: 100_000,
        attachments: [],
        createdAt: '',
        updatedAt: '',
      },
      {
        id: 'p_del_2',
        businessId: 'b1',
        customerId: 'c2',
        name: 'Aso Oke Wrapper',
        status: 'completed',
        orderReceivedAt: '2026-12-01',
        expectedDeliveryAt: '2026-12-08',
        amountCharged: 50_000,
        attachments: [],
        createdAt: '',
        updatedAt: '',
      },
    ];
    const customers: Customer[] = [
      { id: 'c1', businessId: 'b1', fullName: 'Tunde Ade', phoneE164: '+2348030000001', createdAt: '', updatedAt: '' },
      { id: 'c2', businessId: 'b1', fullName: 'Bisi Okafor', phoneE164: '+2348030000002', createdAt: '', updatedAt: '' },
    ];
    const entries: FinanceEntry[] = [
      makeEntry({ id: 'e1', projectId: 'p_open_1', amount: 20_000 }),
      makeEntry({ id: 'e2', projectId: 'p_del_1', amount: 70_000 }),
      makeEntry({ id: 'e3', projectId: 'p_del_2', amount: 30_000 }),
    ];

    const receivables = collectReceivables(projects, customers, entries);
    const groups = groupReceivablesByCustomer(receivables.items, customers);

    expect(groups).toHaveLength(2);
    expect(groups[0].customerId).toBe('c2');
    expect(groups[0].hasDeliveredDebt).toBe(true);
    expect(groups[0].debtorBalance).toBe(30_000);
    expect(groups[0].totalBalance).toBe(50_000);
    expect(groups[0].jobCount).toBe(2);
    expect(groups[0].debtorJobCount).toBe(1);
    expect(groups[1].customerId).toBe('c1');
    expect(groups[1].totalBalance).toBe(100_000);

    const msg = buildDebtorReminderMessage(groups[0], 'DIOKS Couture');
    expect(msg).toContain('Hello Bisi');
    expect(msg).toContain('from DIOKS Couture');
    expect(msg).toContain('₦50,000');
    expect(msg).toContain('Reception Gown & Aso Oke Wrapper');
  });
});
