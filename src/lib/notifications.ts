import type { ReminderCopyInput } from './reminderCopy';

/**
 * Device reminders in browser build.
 * Browser builds cannot schedule background OS notifications, so this module
 * reports `'unsupported'` and the Due tab explains that reminders are in-app.
 */
export type NotificationPermission = 'granted' | 'denied' | 'undetermined' | 'unsupported';

export async function getNotificationPermission(): Promise<NotificationPermission> {
  return 'unsupported';
}

export async function requestNotificationPermission(): Promise<NotificationPermission> {
  return 'unsupported';
}

export interface ReminderToSchedule extends ReminderCopyInput {
  customerId: string;
  dueOn: string;
  daysUntil: number;
}

export interface ScheduleResult {
  scheduled: number;
  permission: NotificationPermission;
}

export async function syncScheduledReminders(
  _items: ReadonlyArray<ReminderToSchedule>,
  _options: { reminderTime: string; timeZone: string },
): Promise<ScheduleResult> {
  return { scheduled: 0, permission: 'unsupported' };
}

export async function cancelScheduledReminders(): Promise<void> {
  // No-op in browser
}
