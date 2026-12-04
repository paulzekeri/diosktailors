import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { daysInMonth, formatMonthDay } from '@/lib/date';
import { colors, layout, radius, spacing } from '@/theme';

import { AppText } from './AppText';
import { Sheet } from './Sheet';

const MONTH_NAMES = [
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

const pad = (value: number) => String(value).padStart(2, '0');

type Props = {
  label: string;
  /** `''` (not given) or `MM-DD`. */
  value: string;
  onChange: (value: string) => void;
  error?: string;
  helper?: string;
};

/**
 * Month + day picker for year-less dates (birthday, anniversary). The year is
 * never asked for and never stored, so no age is implied anywhere. Days follow
 * the chosen month — 31 April cannot be picked — and February offers 29, so a
 * leap-day birthday is possible.
 */
export function MonthDayField({ label, value, onChange, error, helper }: Props) {
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState<number | null>(null);
  const [day, setDay] = useState<number | null>(null);

  const maxDay = month ? daysInMonth(2000, month) : 31;
  const dayNumbers = Array.from({ length: maxDay }, (_, index) => index + 1);
  const ready = month !== null && day !== null && day <= maxDay;

  function openPicker() {
    setMonth(value ? Number(value.slice(0, 2)) : null);
    setDay(value ? Number(value.slice(3, 5)) : null);
    setOpen(true);
  }

  function confirm() {
    if (month === null || day === null) return;
    onChange(`${pad(month)}-${pad(Math.min(day, maxDay))}`);
    setOpen(false);
  }

  function clear() {
    onChange('');
    setOpen(false);
  }

  return (
    <View style={styles.field}>
      <AppText variant="label" color={colors.inkMuted}>
        {label}
      </AppText>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value ? formatMonthDay(value) : 'not set'}. Choose month and day`}
        onPress={openPicker}
        style={[styles.shell, Boolean(error) && styles.invalid]}
      >
        <AppText variant="body" color={value ? colors.ink : colors.inkSubtle}>
          {value ? formatMonthDay(value) : 'Choose month and day'}
        </AppText>
        <AppText variant="caption" weight="semiBold" color={colors.primary}>
          {value ? 'Change' : 'Choose'}
        </AppText>
      </Pressable>

      {error ? (
        <AppText variant="caption" color={colors.danger} accessibilityLiveRegion="polite">
          {error}
        </AppText>
      ) : helper ? (
        <AppText variant="caption" color={colors.inkSubtle}>
          {helper}
        </AppText>
      ) : null}

      <Sheet
        visible={open}
        onClose={() => setOpen(false)}
        title={label}
        subtitle="Month and day only — no year needed"
        footer={
          <View style={styles.footer}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Clear ${label}`}
              onPress={clear}
              style={[styles.footerButton, styles.footerGhost]}
            >
              <AppText variant="label" weight="semiBold" color={colors.inkMuted}>
                Clear
              </AppText>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Save ${label}`}
              accessibilityState={{ disabled: !ready }}
              disabled={!ready}
              onPress={confirm}
              style={[styles.footerButton, styles.footerPrimary, !ready && styles.footerDisabled]}
            >
              <AppText variant="label" weight="semiBold" color={colors.white}>
                Save
              </AppText>
            </Pressable>
          </View>
        }
      >
        <View style={styles.group}>
          <AppText variant="caption" color={colors.inkMuted}>
            Month
          </AppText>
          <View style={styles.grid}>
            {MONTH_NAMES.map((name, index) => {
              const selected = month === index + 1;
              return (
                <Pressable
                  key={name}
                  accessibilityRole="button"
                  accessibilityLabel={name}
                  accessibilityState={{ selected }}
                  onPress={() => setMonth(index + 1)}
                  style={[styles.monthCell, selected && styles.cellSelected]}
                >
                  <AppText
                    variant="caption"
                    weight={selected ? 'semiBold' : 'medium'}
                    color={selected ? colors.white : colors.ink}
                  >
                    {name.slice(0, 3)}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.group}>
          <AppText variant="caption" color={colors.inkMuted}>
            Day
          </AppText>
          <View style={styles.grid}>
            {dayNumbers.map((number) => {
              const selected = day === number;
              return (
                <Pressable
                  key={number}
                  accessibilityRole="button"
                  accessibilityLabel={`Day ${number}`}
                  accessibilityState={{ selected }}
                  onPress={() => setDay(number)}
                  style={[styles.dayCell, selected && styles.cellSelected]}
                >
                  <AppText
                    variant="caption"
                    weight={selected ? 'semiBold' : 'medium'}
                    color={selected ? colors.white : colors.ink}
                  >
                    {number}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.xs + 2 },
  shell: {
    minHeight: layout.inputHeight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
  },
  invalid: { borderColor: colors.danger },
  group: { gap: spacing.sm, marginBottom: spacing.lg },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  monthCell: {
    width: '25%',
    minHeight: layout.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm,
  },
  dayCell: {
    width: '14.28%',
    minHeight: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm,
  },
  cellSelected: { backgroundColor: colors.primary },
  footer: { flexDirection: 'row', gap: spacing.sm },
  footerButton: {
    flex: 1,
    minHeight: layout.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
  },
  footerGhost: { borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: colors.surface },
  footerPrimary: { backgroundColor: colors.primary },
  footerDisabled: { opacity: 0.5 },
});
