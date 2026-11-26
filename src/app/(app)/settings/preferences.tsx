import { Stack, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { PaywallNotice } from '@/components/ui/PaywallNotice';
import { SegmentedTabs } from '@/components/ui/SegmentedTabs';
import { SettingsSection, type SettingsRow } from '@/components/ui/SettingsSection';
import { Sheet } from '@/components/ui/Sheet';
import { SkeletonList } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { Wash } from '@/components/ui/Wash';
import { repositoryErrorCopy, toRepositoryError, type Unit } from '@/data';
import {
  useBusiness,
  useBusinessSettings,
  useSaveBusiness,
  useSaveBusinessSettings,
} from '@/features/settings/queries';
import { useReadOnly } from '@/features/subscription/queries';
import { useSaveTemplate, useTemplates } from '@/features/templates/queries';
import { cancelScheduledReminders, requestNotificationPermission } from '@/lib/notifications';
import { goBack } from '@/lib/navigation';
import { colors, layout, radius, spacing } from '@/theme';

const UNITS: ReadonlyArray<{ value: Unit; label: string }> = [
  { value: 'inches', label: 'Inches (in)' },
  { value: 'cm', label: 'Centimetres (cm)' },
];

const REMINDER_TIMES = ['07:00', '08:00', '12:00', '18:00', '20:00'] as const;

/**
 * Screen 34 — units, default template, reminders and theme.
 *
 * The notifications switch and time are **preferences only** in P7: device
 * scheduling lands in P8 with `expo-notifications`, and the screen says so
 * rather than pretending a notification will arrive.
 */
export default function PreferencesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const toast = useToast();

  const readOnly = useReadOnly();
  const business = useBusiness();
  const settings = useBusinessSettings();
  const templates = useTemplates();

  const saveBusiness = useSaveBusiness();
  const saveSettings = useSaveBusinessSettings();
  const saveTemplate = useSaveTemplate();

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
      // Ask for permission only after a deliberate tap, never on launch.
      const permission = await requestNotificationPermission();

      if (permission === 'denied') {
        toast.show({
          message: 'Notifications are blocked — allow them in your phone settings, then try again.',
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
                  ? 'Saved — device reminders work in the installed app'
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

  const templateRows: SettingsRow[] = (templates.data ?? []).map((template) => ({
    key: template.id,
    label: template.name,
    hint: `${template.fields.length} fields`,
    value: template.isDefault ? 'Default' : undefined,
    onPress: template.isDefault
      ? undefined
      : () =>
          saveTemplate.mutate(
            { ...template, isDefault: true },
            {
              onSuccess: () =>
                toast.show({ message: `${template.name} is now the default`, tone: 'success' }),
              onError: report,
            },
          ),
  }));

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
    <View style={styles.page}>
      <Stack.Screen options={{ animation: 'slide_from_right' }} />
      <Wash variant="screen" />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + spacing.md, paddingBottom: spacing.xxl + insets.bottom },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back to settings"
          onPress={() => goBack(router, '/settings')}
          hitSlop={10}
          style={styles.back}
        >
          <AppText variant="label" weight="semiBold" color={colors.primary}>
            ← Settings
          </AppText>
        </Pressable>

        <View style={styles.header}>
          <AppText variant="h1">Preferences</AppText>
          <AppText variant="body" color={colors.inkMuted}>
            How measurements are written and when DIOKS nudges you.
          </AppText>
        </View>

        {business.isLoading || settings.isLoading ? (
          <SkeletonList rows={2} />
        ) : (
          <>
            <View style={styles.block}>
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
            </View>

            <SettingsSection
              title="Default template"
              rows={templateRows}
              footnote="Used when you start a new set of measurements."
            />

            <Card style={styles.reminders}>
              <Pressable
                accessibilityRole="switch"
                accessibilityState={{ checked: remindersOn }}
                aria-checked={remindersOn}
                accessibilityLabel="Reminder notifications"
                accessibilityHint="Deliveries, measurements and celebrations"
                onPress={() => setReminders(!remindersOn)}
                style={styles.reminderRow}
              >
                <View style={styles.reminderCopy}>
                  <AppText variant="body">Reminder notifications</AppText>
                  <AppText variant="caption" color={colors.inkMuted}>
                    Deliveries, measurements and celebrations
                  </AppText>
                </View>
                {/* The whole row is the control; the switch is the visual state. */}
                <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                  <Switch
                    value={remindersOn}
                    trackColor={{ false: colors.borderStrong, true: colors.primarySoft }}
                    thumbColor={remindersOn ? colors.primary : colors.surface}
                  />
                </View>
              </Pressable>
            </Card>

            <SettingsSection
              rows={reminderRows}
              footnote="Scheduled on this device at the time above, using your studio timezone. Browser builds show this list in-app only."
            />
          </>
        )}
      </ScrollView>

      <Sheet
        visible={timePicker}
        onClose={() => setTimePicker(false)}
        title="Reminder time"
        subtitle="One nudge a day, in your local time."
        footer={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close"
            onPress={() => setTimePicker(false)}
            style={styles.sheetClose}
          >
            <AppText variant="label" color={colors.inkMuted} center>
              Close
            </AppText>
          </Pressable>
        }
      >
        <View style={styles.times}>
          {REMINDER_TIMES.map((time) => {
            const active = time === reminderTime;
            return (
              <Pressable
                key={time}
                accessibilityRole="radio"
                accessibilityState={{ selected: active }}
                accessibilityLabel={time}
                onPress={() => {
                  setTimePicker(false);
                  saveSettings.mutate(
                    { reminderTime: time },
                    {
                      onSuccess: () => toast.show({ message: `Reminders at ${time}`, tone: 'success' }),
                      onError: report,
                    },
                  );
                }}
                style={[styles.time, active && styles.timeActive]}
              >
                <AppText
                  variant="label"
                  weight={active ? 'semiBold' : 'medium'}
                  color={active ? colors.canvas : colors.ink}
                >
                  {time}
                </AppText>
              </Pressable>
            );
          })}
        </View>
        <AppText variant="caption" color={colors.inkSubtle}>
          24-hour clock. You can change this whenever you like.
        </AppText>
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.canvas },
  content: { paddingHorizontal: layout.gutter, gap: spacing.lg },
  back: { minHeight: layout.touchTarget, justifyContent: 'center', alignSelf: 'flex-start' },
  header: { gap: spacing.xxs },
  block: { gap: spacing.sm },
  reminders: { paddingVertical: spacing.md },
  reminderRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  reminderCopy: { flex: 1, gap: spacing.xxs },
  times: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  time: {
    minHeight: layout.touchTarget,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  timeActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  sheetClose: { minHeight: layout.touchTarget, alignItems: 'center', justifyContent: 'center' },
});
