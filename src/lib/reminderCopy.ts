/**
 * Copy for device reminders. One sentence per kind and timing, kept pure so the
 * notification bridge and its tests share it.
 */

export type ReminderKind = 'start' | 'delivery' | 'follow_up' | 'birthday' | 'anniversary';

export interface ReminderCopyInput {
  kind: ReminderKind;
  customerName: string;
  projectName?: string;
  daysUntil: number;
}

const TITLES: Record<ReminderKind, string> = {
  start: 'Start job',
  delivery: 'Delivery',
  follow_up: 'Ready for pickup',
  birthday: 'Birthday',
  anniversary: 'Anniversary',
};

function timing(days: number): string {
  if (days < 0) return 'overdue';
  if (days === 0) return 'today';
  if (days === 1) return 'tomorrow';
  return `in ${days} days`;
}

export function reminderCopy(input: ReminderCopyInput): { title: string; body: string } {
  const base = input.projectName
    ? `${input.customerName} · ${input.projectName}`
    : input.customerName;

  const lateness =
    input.daysUntil < 0
      ? ` · ${Math.abs(input.daysUntil)} ${Math.abs(input.daysUntil) === 1 ? 'day' : 'days'} late`
      : '';

  return {
    title: `${TITLES[input.kind]} ${timing(input.daysUntil)}`,
    body: `${base}${lateness}`,
  };
}
