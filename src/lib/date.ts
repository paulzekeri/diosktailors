/** Date helpers — all calculations are in the device's local calendar. */

export const DAY_MS = 86_400_000;

export function parseISODate(iso: string): Date {
  // Tolerates both `YYYY-MM-DD` and full timestamps (`YYYY-MM-DDTHH:mm:ssZ`).
  const [year, month, day] = iso.slice(0, 10).split('-').map(Number);
  return new Date(year ?? 1970, (month ?? 1) - 1, day ?? 1);
}

export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function toISODate(date: Date): string {
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function addDays(days: number, from: Date = new Date()): Date {
  const next = new Date(from);
  next.setDate(next.getDate() + days);
  return next;
}

export function addDaysISO(days: number, from: Date = new Date()): string {
  return toISODate(addDays(days, from));
}

/** Whole days between today and an ISO date. Negative = overdue. */
export function daysUntil(iso: string, from: Date = new Date()): number {
  return Math.round((startOfDay(parseISODate(iso)).getTime() - startOfDay(from).getTime()) / DAY_MS);
}

/** Next occurrence of a month/day (birthdays, anniversaries). 29 Feb rolls to 1 Mar in non-leap years. */
export function nextOccurrence(iso: string, from: Date = new Date()): Date {
  const source = parseISODate(iso);
  const base = startOfDay(from);
  const candidate = new Date(base.getFullYear(), source.getMonth(), source.getDate());
  if (candidate.getTime() < base.getTime()) {
    return new Date(base.getFullYear() + 1, source.getMonth(), source.getDate());
  }
  return candidate;
}

/** Last calendar day of a month (1-based month). */
export function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

/** True when `MM-DD` is a real month/day. 29 February is accepted. */
export function isRealMonthDay(monthDay: string): boolean {
  const match = /^(\d{2})-(\d{2})$/.exec(monthDay);
  if (!match) return false;
  const month = Number(match[1]);
  const day = Number(match[2]);
  if (month < 1 || month > 12 || day < 1) return false;
  // 2000 is a leap year, so the longest possible February is 29.
  return day <= daysInMonth(2000, month);
}

/** `MM-DD` → `1 May`. For year-less dates: birthdays and anniversaries. */
export function formatMonthDay(monthDay: string): string {
  const [month, day] = monthDay.split('-').map(Number);
  if (!month || !day || month < 1 || month > 12) return monthDay;
  return `${day} ${MONTHS[month - 1]}`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

export function formatShortDate(iso: string): string {
  const date = parseISODate(iso);
  return `${date.getDate()} ${MONTHS[date.getMonth()]}`;
}

export function formatLongDate(iso: string): string {
  const date = parseISODate(iso);
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

/** True when `YYYY-MM-DD` is a real calendar date (`2026-02-30` is not). */
export function isRealISODate(iso: string): boolean {
  const [year, month, day] = iso.split('-').map(Number);
  if (!year || !month || !day) return false;
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

/** "Overdue by 2 days" · "Today" · "Tomorrow" · "In 5 days" */
export function dueLabel(days: number): string {
  if (days < -1) return `Overdue by ${Math.abs(days)} days`;
  if (days === -1) return 'Overdue by 1 day';
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  return `In ${days} days`;
}

export function daysLeftLabel(iso: string, from: Date = new Date()): string {
  const days = Math.max(0, daysUntil(iso, from));
  if (days === 0) return 'ends today';
  if (days === 1) return '1 day left';
  return `${days} days left`;
}

export function formatNaira(amount: number): string {
  return `₦${amount.toLocaleString('en-NG')}`;
}
