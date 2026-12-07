import type { FinanceEntry } from '@/data';
import { addDaysISO, daysInMonth, formatLongDate, isRealISODate, todayISO } from '@/lib/date';
import { shiftMonthKey } from './summary';

export type StatementFilter = 'all' | 'income' | 'expenses';
export type StatementPreset = 'selected_month' | 'this_month' | 'last_month' | 'last_30_days' | 'all_time';

export interface DateRangeSelection {
  fromDate: string;
  toDate: string;
  filter: StatementFilter;
}

export interface DateRangeStatementSummary {
  fromDate: string;
  toDate: string;
  filter: StatementFilter;
  entries: FinanceEntry[];
  entryCount: number;
  incomeCount: number;
  expenseCount: number;
  totalIncome: number;
  jobIncome: number;
  otherIncome: number;
  totalExpenses: number;
  netProfit: number;
  verdict: 'profit' | 'loss' | 'even';
}

export function isValidStatementRange(fromDate: string, toDate: string): boolean {
  if (!isRealISODate(fromDate) || !isRealISODate(toDate)) return false;
  return fromDate <= toDate;
}

/** First and last calendar ISO dates (`YYYY-MM-DD`) for a `YYYY-MM` month key. */
export function monthKeyToDateBounds(monthKey: string): { fromDate: string; toDate: string } {
  const [year, month] = monthKey.split('-').map(Number);
  if (!year || !month || month < 1 || month > 12) {
    const today = todayISO();
    return { fromDate: today, toDate: today };
  }
  const mm = `${month}`.padStart(2, '0');
  const lastDay = `${daysInMonth(year, month)}`.padStart(2, '0');
  return {
    fromDate: `${year}-${mm}-01`,
    toDate: `${year}-${mm}-${lastDay}`,
  };
}

export function buildStatementPresetRange(
  preset: StatementPreset,
  entries: ReadonlyArray<FinanceEntry>,
  activeMonthKey: string,
  today: string = todayISO(),
): { fromDate: string; toDate: string } {
  if (preset === 'selected_month') {
    const bounds = monthKeyToDateBounds(activeMonthKey);
    return {
      fromDate: bounds.fromDate,
      toDate: bounds.toDate > today && activeMonthKey === today.slice(0, 7) ? today : bounds.toDate,
    };
  }

  if (preset === 'this_month') {
    return {
      fromDate: `${today.slice(0, 7)}-01`,
      toDate: today,
    };
  }

  if (preset === 'last_month') {
    const prevKey = shiftMonthKey(today.slice(0, 7), -1);
    return monthKeyToDateBounds(prevKey);
  }

  if (preset === 'last_30_days') {
    const [y, m, d] = today.split('-').map(Number);
    const refDate = new Date(y ?? 2026, (m ?? 1) - 1, d ?? 1);
    return {
      fromDate: addDaysISO(-29, refDate),
      toDate: today,
    };
  }

  // 'all_time'
  if (entries.length === 0) {
    return { fromDate: `${today.slice(0, 7)}-01`, toDate: today };
  }

  let minDate = entries[0].entryDate;
  let maxDate = entries[0].entryDate;
  for (const row of entries) {
    if (row.entryDate < minDate) minDate = row.entryDate;
    if (row.entryDate > maxDate) maxDate = row.entryDate;
  }
  return { fromDate: minDate, toDate: maxDate > today ? maxDate : today };
}

/**
 * Filters entries within `[fromDate, toDate]` (inclusive) and sorts chronologically
 * (oldest first) so the exported statement reads like a ledger from start to end.
 */
export function filterEntriesByDateRange(
  entries: ReadonlyArray<FinanceEntry>,
  selection: DateRangeSelection,
): FinanceEntry[] {
  const { fromDate, toDate, filter } = selection;
  if (!isValidStatementRange(fromDate, toDate)) return [];

  return entries
    .filter((row) => {
      if (row.entryDate < fromDate || row.entryDate > toDate) return false;
      if (filter === 'income') return row.type === 'income';
      if (filter === 'expenses') return row.type === 'expense';
      return true;
    })
    .sort((a, b) => {
      const cmp = a.entryDate.localeCompare(b.entryDate);
      return cmp !== 0 ? cmp : a.createdAt.localeCompare(b.createdAt);
    });
}

export function summarizeDateRangeFinance(
  entries: ReadonlyArray<FinanceEntry>,
  selection: DateRangeSelection,
): DateRangeStatementSummary {
  const scoped = filterEntriesByDateRange(entries, selection);

  let jobIncome = 0;
  let otherIncome = 0;
  let totalExpenses = 0;
  let incomeCount = 0;
  let expenseCount = 0;

  for (const row of scoped) {
    if (row.type === 'income') {
      incomeCount += 1;
      if (row.source === 'job_payment') jobIncome += row.amount;
      else otherIncome += row.amount;
    } else {
      expenseCount += 1;
      totalExpenses += row.amount;
    }
  }

  const totalIncome = jobIncome + otherIncome;
  const netProfit = totalIncome - totalExpenses;
  const verdict = netProfit > 0 ? 'profit' : netProfit < 0 ? 'loss' : 'even';

  return {
    fromDate: selection.fromDate,
    toDate: selection.toDate,
    filter: selection.filter,
    entries: scoped,
    entryCount: scoped.length,
    incomeCount,
    expenseCount,
    totalIncome,
    jobIncome,
    otherIncome,
    totalExpenses,
    netProfit,
    verdict,
  };
}

export function formatStatementPeriodLabel(fromDate: string, toDate: string): string {
  if (!isRealISODate(fromDate) || !isRealISODate(toDate)) return 'Select dates';
  if (fromDate === toDate) return formatLongDate(fromDate);
  return `${formatLongDate(fromDate)} – ${formatLongDate(toDate)}`;
}

export function buildStatementFileName(businessName: string | undefined, fromDate: string, toDate: string): string {
  const slug = (businessName ?? 'DIOKS-Studio')
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32) || 'DIOKS-Studio';
  return `${slug}-Statement-${fromDate}-to-${toDate}.pdf`;
}
