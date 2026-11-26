import { zonedDateTime } from './timeZone';

/**
 * Which reminders are worth scheduling on the device.
 *
 * Pure so it can be tested without a device: take the future items, fire them at
 * the studio's saved reminder time in the studio's timezone, drop anything whose
 * moment has already passed, and keep the nearest N (iOS/Android both cap
 * pending notifications; 20 is the documented budget for this app).
 */

export const MAX_SCHEDULED_REMINDERS = 20;

export interface SchedulableReminder {
  dueOn: string;
  daysUntil: number;
}

export interface ScheduledReminder<T> {
  item: T;
  fireAt: Date;
}

export function selectRemindersToSchedule<T extends SchedulableReminder>(
  items: ReadonlyArray<T>,
  options: {
    /** Local `HH:MM` from Settings → Preferences. */
    reminderTime: string;
    timeZone: string;
    now?: Date;
    limit?: number;
  },
): ScheduledReminder<T>[] {
  const now = options.now ?? new Date();
  const limit = options.limit ?? MAX_SCHEDULED_REMINDERS;

  return items
    .filter((item) => item.daysUntil >= 0)
    .map((item) => ({ item, fireAt: zonedDateTime(item.dueOn, options.reminderTime, options.timeZone) }))
    .filter((entry) => entry.fireAt.getTime() > now.getTime())
    .sort((a, b) => a.fireAt.getTime() - b.fireAt.getTime() || a.item.dueOn.localeCompare(b.item.dueOn))
    .slice(0, limit);
}
