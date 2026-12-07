import { useState, type RefObject } from 'react';

import { AppText } from './AppText';
import type { Unit } from '@/data/types';
import { FRACTION_CHIPS, addFraction, formatMeasurement } from '@/lib/units';
import { colors, fontFamily, fontWeights, layout, radius, spacing } from '@/theme';

type Props = {
  label: string;
  /** Raw text, not a number: fractions are legal input. */
  value: string;
  onChangeText: (value: string) => void;
  unit: Unit;
  /** Last recorded value for this field — tap to reuse "same as last time". */
  ghost?: number | null;
  onUseGhost?: () => void;
  error?: string;
  onFocusChange?: (focused: boolean) => void;
  inputRef?: RefObject<HTMLInputElement | null>;
};

/**
 * One measurement row (§4.6.3): label, decimal input with the unit suffix, a
 * grey ghost of the previous value, and fraction chips for the focused field.
 * Chips only appear while the field is focused so 18 rows stay compact.
 */
export function MeasurementInput({
  label,
  value,
  onChangeText,
  unit,
  ghost,
  onUseGhost,
  error,
  onFocusChange,
  inputRef,
}: Props) {
  const [focused, setFocused] = useState(false);
  const showGhost = typeof ghost === 'number' && onUseGhost !== undefined;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.xs }}>
      <div
        style={{
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: spacing.sm,
        }}
      >
        <AppText variant="label" color={colors.inkMuted}>
          {label}
        </AppText>
        {showGhost ? (
          <button
            type="button"
            aria-label={`Use last ${label}, ${formatMeasurement(ghost, unit)}`}
            onClick={onUseGhost}
            style={{
              background: 'none',
              border: 'none',
              padding: '2px 0',
              cursor: 'pointer',
            }}
          >
            <AppText variant="caption" color={colors.inkSubtle}>
              last {formatMeasurement(ghost, unit)}
            </AppText>
          </button>
        ) : null}
      </div>

      <div
        style={{
          minHeight: layout.touchTarget + 4,
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.sm,
          paddingLeft: spacing.md,
          paddingRight: spacing.md,
          border: `1px solid ${error ? colors.danger : focused ? colors.primary : colors.borderStrong}`,
          borderRadius: radius.sm,
          backgroundColor: error || focused ? colors.surface : colors.surfaceWell,
        }}
      >
        <input
          ref={inputRef}
          type="text"
          inputMode="decimal"
          value={value}
          onChange={(e) => onChangeText(e.target.value)}
          onFocus={() => {
            setFocused(true);
            onFocusChange?.(true);
          }}
          onBlur={() => {
            setFocused(false);
            onFocusChange?.(false);
          }}
          placeholder="—"
          aria-label={label}
          style={{
            flex: 1,
            width: '100%',
            minHeight: layout.touchTarget,
            color: colors.ink,
            fontFamily: fontFamily.semiBold,
            fontWeight: fontWeights.semiBold,
            fontSize: 17,
            paddingTop: spacing.sm,
            paddingBottom: spacing.sm,
            border: 'none',
            outline: 'none',
            backgroundColor: 'transparent',
          }}
        />
        <AppText variant="label" color={colors.inkSubtle}>
          {unit === 'inches' ? 'in' : 'cm'}
        </AppText>
      </div>

      {focused && unit === 'inches' ? (
        <div
          className="no-scrollbar"
          style={{
            display: 'flex',
            flexDirection: 'row',
            gap: spacing.xs,
            paddingTop: 2,
            paddingBottom: 2,
            overflowX: 'auto',
          }}
        >
          {FRACTION_CHIPS.map((chip) => (
            <button
              key={chip.label}
              type="button"
              aria-label={`${chip.numerator} over ${chip.denominator}`}
              onMouseDown={(e) => {
                // Keep focus on the input when clicking a fraction chip.
                e.preventDefault();
                onChangeText(addFraction(value, chip.numerator, chip.denominator));
              }}
              style={{
                minWidth: layout.touchTarget,
                height: 32,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                paddingLeft: spacing.sm,
                paddingRight: spacing.sm,
                borderRadius: radius.full,
                backgroundColor: colors.primaryTint,
                border: 'none',
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              <AppText variant="label" weight="semiBold" color={colors.primary}>
                {chip.label}
              </AppText>
            </button>
          ))}
        </div>
      ) : null}

      {error ? (
        <AppText variant="caption" color={colors.danger} aria-live="polite">
          {error}
        </AppText>
      ) : null}
    </div>
  );
}
