import type {
  Customer,
  FinanceEntry,
  FinanceExpenseSource,
  FinanceIncomeSource,
  FinanceSource,
  Project,
} from '@/data';
import { formatLongDate, todayISO } from '@/lib/date';

const FULL_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export const FINANCE_SOURCE_META: Record<
  FinanceSource,
  { label: string; shortLabel: string; type: 'income' | 'expense'; helper: string }
> = {
  job_payment: {
    label: 'Job payment / balance',
    shortLabel: 'Job payment',
    type: 'income',
    helper: 'Customer deposit or balance collected for tailoring',
  },
  item_sale: {
    label: 'Sold thread, needle or button',
    shortLabel: 'Shop sale',
    type: 'income',
    helper: 'Tailoring accessories sold from your shop tray',
  },
  other_income: {
    label: 'Alterations & other income',
    shortLabel: 'Other income',
    type: 'income',
    helper: 'Shop item sales, express repairs, or other earnings',
  },
  general: {
    label: 'Expense',
    shortLabel: 'Expense',
    type: 'expense',
    helper: 'Supplies, outside weaving, bills, fuel, repairs, or personal draw',
  },
  materials: {
    label: 'Lining, threads, buttons & supplies',
    shortLabel: 'Materials',
    type: 'expense',
    helper: 'Lining, threads, needles, buttons, zippers, gumstay',
  },
  outside_work: {
    label: 'Outside weaving & finishing',
    shortLabel: 'Outside weaving',
    type: 'expense',
    helper: 'Overlocking/weaving done outside, buttonholes, beading',
  },
  operations: {
    label: 'Shop & running costs',
    shortLabel: 'Shop costs',
    type: 'expense',
    helper: 'Fuel, light bill, generator service, food, transport',
  },
};

export const INCOME_SOURCES: ReadonlyArray<FinanceIncomeSource> = ['job_payment', 'item_sale', 'other_income'];
export const EXPENSE_SOURCES: ReadonlyArray<FinanceExpenseSource> = ['general', 'materials', 'outside_work', 'operations'];

export const QUICK_PRESETS: Record<FinanceSource, ReadonlyArray<string>> = {
  job_payment: ['Part payment', 'Balance payment', 'Full payment'],
  item_sale: [
    'Sold threads',
    'Sold machine needles',
    'Sold buttons',
    'Sold invisible zippers',
    'Sold hemming gum',
  ],
  other_income: ['Sold 3 yards lining', 'Sold threads & buttons', 'Express alteration'],
  general: ['Light bill', 'Fuel', 'Generator repair', 'Food / lunch', 'Lining & threads', 'Outside weaving'],
  materials: [
    'Bought lining',
    'Bought threads & needles',
    'Bought buttons & zips',
    'Bought gumstay / collar stay',
    'Bought bridal boning',
  ],
  outside_work: [
    'Outside weaving (overlocking)',
    'Outside buttonholes',
    'Outside embroidery / monogram',
    'Outside beading / stones',
  ],
  operations: ['Generator fuel & power', 'Machine oil & service', 'Market transport / dispatch', 'Shop supplies'],
};

/** Returns `YYYY-MM` for today (or a provided date). */
export function currentMonthKey(from: Date = new Date()): string {
  const month = `${from.getMonth() + 1}`.padStart(2, '0');
  return `${from.getFullYear()}-${month}`;
}

/** Shifts a `YYYY-MM` month key by `delta` months (+1 or -1). */
export function shiftMonthKey(monthKey: string, delta: number): string {
  const [year, month] = monthKey.split('-').map(Number);
  const next = new Date(year ?? 2026, (month ?? 1) - 1 + delta, 1);
  const m = `${next.getMonth() + 1}`.padStart(2, '0');
  return `${next.getFullYear()}-${m}`;
}

/** Formats `2026-12` as `December 2026`. */
export function formatMonthHeading(monthKey: string): string {
  const [year, month] = monthKey.split('-').map(Number);
  if (!year || !month || month < 1 || month > 12) return monthKey;
  return `${FULL_MONTHS[month - 1]} ${year}`;
}

export function formatEntryDayHeading(isoDate: string): string {
  const today = todayISO();
  if (isoDate === today) return 'Today';
  const todayParts = today.split('-').map(Number);
  const yesterday = new Date(todayParts[0], todayParts[1] - 1, todayParts[2] - 1);
  const yMonth = `${yesterday.getMonth() + 1}`.padStart(2, '0');
  const yDay = `${yesterday.getDate()}`.padStart(2, '0');
  if (isoDate === `${yesterday.getFullYear()}-${yMonth}-${yDay}`) return 'Yesterday';
  return formatLongDate(isoDate);
}

export interface ProjectPaymentSummary {
  charged: number;
  paid: number;
  balance: number;
  overpaid: number;
  expenses: number;
  status: 'unpriced' | 'unpaid' | 'partial' | 'paid';
}

export function sumProjectPaid(projectId: string, entries: ReadonlyArray<FinanceEntry>): number {
  return entries
    .filter((row) => row.type === 'income' && row.source === 'job_payment' && row.projectId === projectId)
    .reduce((sum, row) => sum + row.amount, 0);
}

export function sumProjectExpenses(projectId: string, entries: ReadonlyArray<FinanceEntry>): number {
  return entries
    .filter((row) => row.type === 'expense' && row.projectId === projectId)
    .reduce((sum, row) => sum + row.amount, 0);
}

export function projectPaymentSummary(
  project: Pick<Project, 'id' | 'amountCharged'>,
  entries: ReadonlyArray<FinanceEntry>,
): ProjectPaymentSummary {
  const charged = Math.max(0, project.amountCharged ?? 0);
  const paid = sumProjectPaid(project.id, entries);
  const expenses = sumProjectExpenses(project.id, entries);

  if (charged === 0) {
    return {
      charged: 0,
      paid,
      balance: 0,
      overpaid: 0,
      expenses,
      status: paid > 0 ? 'partial' : 'unpriced',
    };
  }

  const balance = Math.max(0, charged - paid);
  const overpaid = Math.max(0, paid - charged);
  const status = paid === 0 ? 'unpaid' : balance > 0 ? 'partial' : 'paid';
  return { charged, paid, balance, overpaid, expenses, status };
}

export interface MonthFinanceSummary {
  monthKey: string;
  entryCount: number;
  totalIncome: number;
  jobIncome: number;
  itemSalesIncome: number;
  otherIncome: number;
  totalExpenses: number;
  materialsExpense: number;
  outsideWorkExpense: number;
  operationsExpense: number;
  netProfit: number;
  verdict: 'profit' | 'loss' | 'even';
}

export function summarizeMonthFinance(
  entries: ReadonlyArray<FinanceEntry>,
  monthKey: string | 'all',
): MonthFinanceSummary {
  const scoped = monthKey === 'all' ? entries : entries.filter((row) => row.entryDate.startsWith(monthKey));

  let jobIncome = 0;
  let itemSalesIncome = 0;
  let otherIncome = 0;
  let materialsExpense = 0;
  let outsideWorkExpense = 0;
  let operationsExpense = 0;

  for (const row of scoped) {
    if (row.type === 'income') {
      if (row.source === 'job_payment') jobIncome += row.amount;
      else if (row.source === 'item_sale') itemSalesIncome += row.amount;
      else otherIncome += row.amount;
    } else {
      if (row.source === 'materials') materialsExpense += row.amount;
      else if (row.source === 'outside_work') outsideWorkExpense += row.amount;
      else operationsExpense += row.amount;
    }
  }

  const totalIncome = jobIncome + itemSalesIncome + otherIncome;
  const totalExpenses = materialsExpense + outsideWorkExpense + operationsExpense;
  const netProfit = totalIncome - totalExpenses;
  const verdict = netProfit > 0 ? 'profit' : netProfit < 0 ? 'loss' : 'even';

  return {
    monthKey,
    entryCount: scoped.length,
    totalIncome,
    jobIncome,
    itemSalesIncome,
    otherIncome,
    totalExpenses,
    materialsExpense,
    outsideWorkExpense,
    operationsExpense,
    netProfit,
    verdict,
  };
}

export interface ProjectReceivable {
  project: Project;
  customerName: string;
  customerPhone?: string;
  charged: number;
  paid: number;
  balance: number;
  /** True when the outfit has already been delivered to the customer while a balance remains. */
  isDebtor: boolean;
}

export function collectReceivables(
  projects: ReadonlyArray<Project>,
  customers: ReadonlyArray<Customer>,
  entries: ReadonlyArray<FinanceEntry>,
): {
  items: ProjectReceivable[];
  totalReceivable: number;
  debtors: ProjectReceivable[];
  totalDebtorBalance: number;
} {
  const byCustomer = new Map(customers.map((c) => [c.id, c]));
  const items: ProjectReceivable[] = [];

  for (const project of projects) {
    if (project.status === 'archived') continue;
    const summary = projectPaymentSummary(project, entries);
    if (summary.balance > 0) {
      const cust = byCustomer.get(project.customerId);
      items.push({
        project,
        customerName: cust?.fullName ?? 'Customer',
        customerPhone: cust?.whatsappE164 ?? cust?.phoneE164,
        charged: summary.charged,
        paid: summary.paid,
        balance: summary.balance,
        isDebtor: project.status === 'delivered',
      });
    }
  }

  items.sort((a, b) => {
    if (a.isDebtor !== b.isDebtor) return a.isDebtor ? -1 : 1;
    return b.balance - a.balance;
  });
  const totalReceivable = items.reduce((sum, item) => sum + item.balance, 0);
  const debtors = items.filter((item) => item.isDebtor);
  const totalDebtorBalance = debtors.reduce((sum, item) => sum + item.balance, 0);
  return { items, totalReceivable, debtors, totalDebtorBalance };
}

export interface CustomerReceivableGroup {
  customerId: string;
  customerName: string;
  customerPhone?: string;
  customerPhotoUrl?: string;
  jobs: ProjectReceivable[];
  totalBalance: number;
  debtorBalance: number;
  hasDeliveredDebt: boolean;
  jobCount: number;
  debtorJobCount: number;
}

export function groupReceivablesByCustomer(
  items: ReadonlyArray<ProjectReceivable>,
  customers: ReadonlyArray<Customer>,
): CustomerReceivableGroup[] {
  const byCustomer = new Map(customers.map((c) => [c.id, c]));
  const grouped = new Map<string, CustomerReceivableGroup>();

  for (const item of items) {
    const cid = item.project.customerId;
    const customer = byCustomer.get(cid);
    const existing = grouped.get(cid);
    if (existing) {
      existing.jobs.push(item);
      existing.totalBalance += item.balance;
      existing.jobCount += 1;
      if (item.isDebtor) {
        existing.debtorBalance += item.balance;
        existing.hasDeliveredDebt = true;
        existing.debtorJobCount += 1;
      }
    } else {
      grouped.set(cid, {
        customerId: cid,
        customerName: item.customerName,
        customerPhone: item.customerPhone,
        customerPhotoUrl: customer?.photoUrl,
        jobs: [item],
        totalBalance: item.balance,
        debtorBalance: item.isDebtor ? item.balance : 0,
        hasDeliveredDebt: item.isDebtor,
        jobCount: 1,
        debtorJobCount: item.isDebtor ? 1 : 0,
      });
    }
  }

  return Array.from(grouped.values()).sort((a, b) => {
    if (a.hasDeliveredDebt !== b.hasDeliveredDebt) return a.hasDeliveredDebt ? -1 : 1;
    if (a.debtorBalance !== b.debtorBalance) return b.debtorBalance - a.debtorBalance;
    if (a.totalBalance !== b.totalBalance) return b.totalBalance - a.totalBalance;
    return a.customerName.localeCompare(b.customerName);
  });
}

export function buildDebtorReminderMessage(
  group: Pick<CustomerReceivableGroup, 'customerName' | 'totalBalance' | 'jobs'>,
  businessName?: string,
): string {
  const firstName = group.customerName.trim().split(/\s+/)[0] || 'there';
  const studio = businessName?.trim() ? ` from ${businessName.trim()}` : '';
  const jobNames = group.jobs.map((j) => j.project.name).slice(0, 2);
  const jobsText =
    group.jobs.length > 2
      ? `${jobNames.join(', ')} and ${group.jobs.length - 2} more`
      : jobNames.join(' & ');
  const amountText = `₦${group.totalBalance.toLocaleString('en-NG')}`;
  return `Hello ${firstName}, friendly reminder${studio} about your balance of ${amountText} for ${jobsText}. Thank you!`;
}

export interface DailyCashGroup {
  date: string;
  label: string;
  entries: FinanceEntry[];
  income: number;
  expenses: number;
  net: number;
}

export function groupEntriesByDay(entries: ReadonlyArray<FinanceEntry>): DailyCashGroup[] {
  const byDate = new Map<string, FinanceEntry[]>();
  const sorted = [...entries].sort((a, b) => {
    const cmp = b.entryDate.localeCompare(a.entryDate);
    return cmp !== 0 ? cmp : b.createdAt.localeCompare(a.createdAt);
  });

  for (const entry of sorted) {
    const bucket = byDate.get(entry.entryDate);
    if (bucket) bucket.push(entry);
    else byDate.set(entry.entryDate, [entry]);
  }

  return Array.from(byDate.entries()).map(([date, dayEntries]) => {
    const income = dayEntries
      .filter((e) => e.type === 'income')
      .reduce((sum, e) => sum + e.amount, 0);
    const expenses = dayEntries
      .filter((e) => e.type === 'expense')
      .reduce((sum, e) => sum + e.amount, 0);
    return {
      date,
      label: formatEntryDayHeading(date),
      entries: dayEntries,
      income,
      expenses,
      net: income - expenses,
    };
  });
}
