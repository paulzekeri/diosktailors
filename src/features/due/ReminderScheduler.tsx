import { useEffect, useState } from 'react';

import { useBusiness, useBusinessSettings } from '@/features/settings/queries';
import {
  getNotificationPermission,
  syncScheduledReminders,
  type NotificationPermission,
} from '@/lib/notifications';

import { useDueItems } from './queries';

/**
 * Keeps the device's pending reminders in step with the due engine.
 *
 * Mounted once in the `(app)` layout. Silent by design: it never prompts — the
 * Preferences switch asks for permission — and simply re-syncs the nearest 20
 * reminders at the saved time whenever the data changes.
 */
export function ReminderScheduler() {
  const business = useBusiness();
  const settings = useBusinessSettings();
  const due = useDueItems(30);

  const enabled = settings.data?.remindersEnabled ?? false;
  const reminderTime = settings.data?.reminderTime;
  const timeZone = business.data?.timezone;

  useEffect(() => {
    if (!enabled || !reminderTime || !timeZone || due.isLoading) return;

    let active = true;
    void (async () => {
      const permission = await getNotificationPermission();
      if (!active || permission !== 'granted') return;
      await syncScheduledReminders(due.items, { reminderTime, timeZone });
    })();

    return () => {
      active = false;
    };
  }, [enabled, reminderTime, timeZone, due.isLoading, due.items]);

  return null;
}

export interface ReminderStatus {
  permission: NotificationPermission | null;
  enabled: boolean;
  reminderTime: string;
}

/** Read-only status so screens can explain why reminders are silent. */
export function useReminderStatus(): ReminderStatus {
  const settings = useBusinessSettings();
  const [permission, setPermission] = useState<NotificationPermission | null>(null);

  useEffect(() => {
    let active = true;
    void getNotificationPermission().then((next) => {
      if (active) setPermission(next);
    });
    return () => {
      active = false;
    };
  }, []);

  return {
    permission,
    enabled: settings.data?.remindersEnabled ?? false,
    reminderTime: settings.data?.reminderTime ?? '08:00',
  };
}
