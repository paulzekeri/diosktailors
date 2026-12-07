import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { Screen } from '@/components/layout/Screen';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { PaywallNotice } from '@/components/ui/PaywallNotice';
import { SegmentedTabs } from '@/components/ui/SegmentedTabs';
import { SettingsSection, type SettingsRow } from '@/components/ui/SettingsSection';
import { Sheet } from '@/components/ui/Sheet';
import { SkeletonList } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { repositoryErrorCopy, toRepositoryError, type Unit } from '@/data';
import {
  useBusiness,
  useBusinessSettings,
  useSaveBusiness,
  useSaveBusinessSettings,
} from '@/features/settings/queries';
import { useReadOnly } from '@/features/subscription/queries';
import { goBack } from '@/lib/navigation';
import { cancelScheduledReminders, requestNotificationPermission } from '@/lib/notifications';
import { colors, layout, radius, spacing } from '@/theme';

const UNITS: ReadonlyArray<{ value: Unit; label: string }> = [
  { value: 'inches', label: 'Inches (in)' },
  { value: 'cm', label: 'Centimetres (cm)' },
];

const REMINDER_TIMES = ['07:00', '08:00', '12:00', '18:00', '20:00'] as const;

export function PreferencesPage() {
  const navigate = useNavigate();
  const toast = useToast();

  const readOnly = useReadOnly();
  const business = useBusiness();
  const settings = useBusinessSettings();

  const saveBusiness = useSaveBusiness();
  const saveSettings = useSaveBusinessSettings();

  const [timePicker, setTimePicker] = useState(false);

  function report(error: unknown) {
    toast.show({
      message: repositoryErrorCopy[toRepositoryError(error).code],
      tone: 'danger',
      duration: 6000,
    });
  }

  function setReminders(next: boolean) {
    if (!next) {
      void cancelScheduledReminders();
      saveSettings.mutate(
        { remindersEnabled: false },
        {
          onSuccess: () => toast.show({ message: 'Reminders turned off', tone: 'success' }),
          onError: report,
        },
      );
      return;
    }

    void (async () => {
      const permission = await requestNotificationPermission();

      if (permission === 'denied') {
        toast.show({
          message: 'Notifications are blocked — allow them in your browser settings, then try again.',
          tone: 'danger',
          duration: 6000,
        });
        return;
      }

      saveSettings.mutate(
        { remindersEnabled: true },
        {
          onSuccess: () =>
            toast.show({
              message:
                permission === 'unsupported'
                  ? 'Saved — reminders appear in your Notifications feed'
                  : `Reminders on · ${reminderTime} each day`,
              tone: 'success',
              duration: permission === 'unsupported' ? 6000 : 4200,
            }),
          onError: report,
        },
      );
    })();
  }

  if (readOnly) return <PaywallNotice backTo="/settings" />;

  const unit = business.data?.preferredUnit ?? 'inches';
  const remindersOn = settings.data?.remindersEnabled ?? false;
  const reminderTime = settings.data?.reminderTime ?? '08:00';

  const reminderRows: SettingsRow[] = [
    {
      key: 'time',
      label: 'Reminder time',
      hint: remindersOn ? 'When the daily nudge is prepared' : 'Turn reminders on to choose a time',
      value: reminderTime,
      disabled: !remindersOn,
      onPress: () => setTimePicker(true),
    },
    {
      key: 'theme',
      label: 'Theme',
      value: 'Light',
      hint: 'Dark mode comes after launch',
      disabled: true,
    },
  ];

  return (
    <div style={{ position: 'relative', flex: 1, height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <Screen contentStyle={{ paddingTop: spacing.md, gap: spacing.lg }} bottomPadding={spacing.xxl}>
        <button
          type="button"
          aria-label="Back to settings"
          onClick={() => goBack(navigate, '/settings')}
          style={{
            minHeight: layout.touchTarget,
            display: 'inline-flex',
            alignItems: 'center',
            alignSelf: 'flex-start',
            background: 'none',
            border: 'none',
            padding: 0,
            cursor: 'pointer',
          }}
        >
          <AppText variant="label" weight="semiBold" color={colors.primary}>
            ← Settings
          </AppText>
        </button>

        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xxs }}>
          <AppText variant="h1">Preferences</AppText>
          <AppText variant="body" color={colors.inkMuted}>
            How measurements are written and when DIOKS nudges you.
          </AppText>
        </div>

        {business.isLoading || settings.isLoading ? (
          <SkeletonList rows={2} />
        ) : (
          <>
            <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm }}>
              <AppText variant="micro" color={colors.inkSubtle}>
                Measurement unit
              </AppText>
              <SegmentedTabs
                accessibilityLabel="Preferred measurement unit"
                value={unit}
                onChange={(next) =>
                  saveBusiness.mutate(
                    { preferredUnit: next },
                    {
                      onSuccess: () =>
                        toast.show({
                          message: `New measurements will be in ${
                            next === 'inches' ? 'inches' : 'centimetres'
                          }`,
                          tone: 'success',
                        }),
                      onError: report,
                    },
                  )
                }
                options={UNITS}
              />
              <AppText variant="caption" color={colors.inkSubtle}>
                Saved versions keep the unit they were recorded in — switching never rewrites history.
              </AppText>
            </div>

            <Card style={{ paddingTop: spacing.md, paddingBottom: spacing.md }}>
              <button
                type="button"
                role="switch"
                aria-checked={remindersOn}
                aria-label="Reminder notifications"
                onClick={() => setReminders(!remindersOn)}
                style={{
                  width: '100%',
                  display: 'flex',
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: spacing.md,
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  textAlign: 'left',
                  cursor: 'pointer',
                }}
              >
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: spacing.xxs }}>
                  <AppText variant="body">Reminder notifications</AppText>
                  <AppText variant="caption" color={colors.inkMuted}>
                    Deliveries, measurements and celebrations
                  </AppText>
                </div>
                <span
                  aria-hidden="true"
                  style={{
                    width: 48,
                    height: 28,
                    borderRadius: radius.full,
                    backgroundColor: remindersOn ? colors.primarySoft : colors.borderStrong,
                    padding: 3,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: remindersOn ? 'flex-end' : 'flex-start',
                    transition: 'background-color 140ms ease',
                    flexShrink: 0,
                  }}
                >
                  <span
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: radius.full,
                      backgroundColor: remindersOn ? colors.primary : colors.surface,
                      boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
                    }}
                  />
                </span>
              </button>
            </Card>

            <SettingsSection
              rows={reminderRows}
              footnote="Scheduled on this device at the time above, using your studio timezone. Browser builds show this list in-app only."
            />
          </>
        )}
      </Screen>

      <Sheet
        visible={timePicker}
        onClose={() => setTimePicker(false)}
        title="Reminder time"
        subtitle="One nudge a day, in your local time."
        footer={
          <button
            type="button"
            aria-label="Close"
            onClick={() => setTimePicker(false)}
            style={{
              minHeight: layout.touchTarget,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '100%',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
            }}
          >
            <AppText variant="label" color={colors.inkMuted} center>
              Close
            </AppText>
          </button>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          {REMINDER_TIMES.map((time) => {
            const active = time === reminderTime;
            return (
              <button
                key={time}
                type="button"
                role="radio"
                aria-checked={active}
                aria-label={time}
                onClick={() => {
                  setTimePicker(false);
                  saveSettings.mutate(
                    { reminderTime: time },
                    {
                      onSuccess: () => toast.show({ message: `Reminders at ${time}`, tone: 'success' }),
                      onError: report,
                    },
                  );
                }}
                style={{
                  minHeight: layout.touchTarget,
                  paddingLeft: spacing.lg,
                  paddingRight: spacing.lg,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: radius.full,
                  border: `1px solid ${active ? colors.primary : colors.border}`,
                  backgroundColor: active ? colors.primary : colors.surface,
                  cursor: 'pointer',
                }}
              >
                <AppText
                  variant="label"
                  weight={active ? 'semiBold' : 'medium'}
                  color={active ? colors.canvas : colors.ink}
                >
                  {time}
                </AppText>
              </button>
            );
          })}
        </div>
        <AppText variant="caption" color={colors.inkSubtle}>
          24-hour clock. You can change this whenever you like.
        </AppText>
      </Sheet>
    </div>
  );
}
