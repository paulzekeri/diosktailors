import { useState } from 'react';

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
 * never asked for and never stored, so no age is implied anywhere.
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
    <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs + 2 }}>
      <AppText variant="label" color={colors.inkMuted}>
        {label}
      </AppText>

      <button
        type="button"
        aria-label={`${label}: ${value ? formatMonthDay(value) : 'not set'}. Choose month and day`}
        onClick={openPicker}
        style={{
          minHeight: layout.inputHeight,
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: spacing.sm,
          paddingLeft: spacing.lg,
          paddingRight: spacing.lg,
          border: `1px solid ${error ? colors.danger : colors.borderStrong}`,
          borderRadius: radius.sm,
          backgroundColor: colors.surface,
          cursor: 'pointer',
          textAlign: 'left',
        }}
      >
        <AppText variant="body" color={value ? colors.ink : colors.inkSubtle}>
          {value ? formatMonthDay(value) : 'Choose month and day'}
        </AppText>
        <AppText variant="caption" weight="semiBold" color={colors.primary}>
          {value ? 'Change' : 'Choose'}
        </AppText>
      </button>

      {error ? (
        <AppText variant="caption" color={colors.danger} aria-live="polite">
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
          <div style={{ display: 'flex', flexDirection: 'row', gap: spacing.sm }}>
            <button
              type="button"
              aria-label={`Clear ${label}`}
              onClick={clear}
              style={{
                flex: 1,
                minHeight: layout.touchTarget,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: radius.md,
                border: `1px solid ${colors.borderStrong}`,
                backgroundColor: colors.surface,
                cursor: 'pointer',
              }}
            >
              <AppText variant="label" weight="semiBold" color={colors.inkMuted}>
                Clear
              </AppText>
            </button>
            <button
              type="button"
              aria-label={`Save ${label}`}
              disabled={!ready}
              onClick={confirm}
              style={{
                flex: 1,
                minHeight: layout.touchTarget,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: radius.md,
                border: 'none',
                backgroundColor: colors.primary,
                opacity: ready ? 1 : 0.5,
                cursor: ready ? 'pointer' : 'not-allowed',
              }}
            >
              <AppText variant="label" weight="semiBold" color={colors.white}>
                Save
              </AppText>
            </button>
          </div>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm, marginBottom: spacing.lg }}>
          <AppText variant="caption" color={colors.inkMuted}>
            Month
          </AppText>
          <div style={{ display: 'flex', flexDirection: 'row', flexWrap: 'wrap' }}>
            {MONTH_NAMES.map((name, index) => {
              const selected = month === index + 1;
              return (
                <button
                  key={name}
                  type="button"
                  aria-label={name}
                  aria-pressed={selected}
                  onClick={() => setMonth(index + 1)}
                  style={{
                    width: '25%',
                    minHeight: layout.touchTarget,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: radius.sm,
                    border: 'none',
                    backgroundColor: selected ? colors.primary : 'transparent',
                    cursor: 'pointer',
                  }}
                >
                  <AppText
                    variant="caption"
                    weight={selected ? 'semiBold' : 'medium'}
                    color={selected ? colors.white : colors.ink}
                  >
                    {name.slice(0, 3)}
                  </AppText>
                </button>
              );
            })}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.sm, marginBottom: spacing.sm }}>
          <AppText variant="caption" color={colors.inkMuted}>
            Day
          </AppText>
          <div style={{ display: 'flex', flexDirection: 'row', flexWrap: 'wrap' }}>
            {dayNumbers.map((number) => {
              const selected = day === number;
              return (
                <button
                  key={number}
                  type="button"
                  aria-label={`Day ${number}`}
                  aria-pressed={selected}
                  onClick={() => setDay(number)}
                  style={{
                    width: '14.28%',
                    minHeight: 38,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: radius.sm,
                    border: 'none',
                    backgroundColor: selected ? colors.primary : 'transparent',
                    cursor: 'pointer',
                  }}
                >
                  <AppText
                    variant="caption"
                    weight={selected ? 'semiBold' : 'medium'}
                    color={selected ? colors.white : colors.ink}
                  >
                    {number}
                  </AppText>
                </button>
              );
            })}
          </div>
        </div>
      </Sheet>
    </div>
  );
}
