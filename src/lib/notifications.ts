import { Platform } from 'react-native';

import { reminderCopy, type ReminderCopyInput } from './reminderCopy';
import { selectRemindersToSchedule } from './reminderSchedule';

/**
 * Device reminders.
 *
 * `expo-notifications` is native-only, so it is imported lazily and every entry
 * point answers `'unsupported'` on web — the Due tab then explains that browser
 * reminders are in-app only. Permission is never requested from this module; the
 * Preferences switch asks, so the prompt always follows a deliberate tap.
 */

type NotificationsModule = typeof import('expo-notifications');

export type NotificationPermission = 'granted' | 'denied' | 'undetermined' | 'unsupported';

const CHANNEL_ID = 'reminders';

async function loadModule(): Promise<NotificationsModule | null> {
  if (Platform.OS === 'web') return null;
  return import('expo-notifications');
}

function toPermission(settings: { granted: boolean; canAskAgain: boolean }): NotificationPermission {
  if (settings.granted) return 'granted';
  return settings.canAskAgain ? 'undetermined' : 'denied';
}

export async function getNotificationPermission(): Promise<NotificationPermission> {
  const module = await loadModule();
  if (!module) return 'unsupported';
  try {
    return toPermission(await module.getPermissionsAsync());
  } catch {
    return 'unsupported';
  }
}

/** Shows the OS prompt once; later refusals return `'denied'` without nagging. */
export async function requestNotificationPermission(): Promise<NotificationPermission> {
  const module = await loadModule();
  if (!module) return 'unsupported';
  try {
    const existing = await module.getPermissionsAsync();
    if (existing.granted) return 'granted';
    if (!existing.canAskAgain) return 'denied';
    return toPermission(await module.requestPermissionsAsync());
  } catch {
    return 'unsupported';
  }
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

/**
 * Cancels what we scheduled before and re-schedules the nearest 20 future
 * reminders at the saved time. Safe to call on every launch/focus: it is
 * idempotent by replacement.
 */
export async function syncScheduledReminders(
  items: ReadonlyArray<ReminderToSchedule>,
  options: { reminderTime: string; timeZone: string },
): Promise<ScheduleResult> {
  const module = await loadModule();
  if (!module) return { scheduled: 0, permission: 'unsupported' };

  const permission = await getNotificationPermission();
  if (permission !== 'granted') return { scheduled: 0, permission };

  try {
    await module.cancelAllScheduledNotificationsAsync();

    if (Platform.OS === 'android') {
      await module.setNotificationChannelAsync(CHANNEL_ID, {
        name: 'Reminders',
        importance: module.AndroidImportance.DEFAULT,
      });
    }

    const entries = selectRemindersToSchedule(items, {
      reminderTime: options.reminderTime,
      timeZone: options.timeZone,
    });

    for (const { item, fireAt } of entries) {
      const copy = reminderCopy(item);
      await module.scheduleNotificationAsync({
        content: {
          title: copy.title,
          body: copy.body,
          data: { customerId: item.customerId, kind: item.kind, dueOn: item.dueOn },
        },
        trigger: {
          type: module.SchedulableTriggerInputTypes.DATE,
          date: fireAt,
          channelId: Platform.OS === 'android' ? CHANNEL_ID : undefined,
        },
      });
    }

    return { scheduled: entries.length, permission };
  } catch {
    return { scheduled: 0, permission: 'denied' };
  }
}

export async function cancelScheduledReminders(): Promise<void> {
  const module = await loadModule();
  if (!module) return;
  try {
    await module.cancelAllScheduledNotificationsAsync();
  } catch {
    // Nothing scheduled, or notifications unavailable — nothing to undo.
  }
}
