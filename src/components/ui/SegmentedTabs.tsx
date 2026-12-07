import { AppText } from './AppText';
import { colors, layout, radius, shadows, spacing } from '@/theme';

type Option<T extends string> = {
  value: T;
  label: string;
  /** Optional count, rendered after the label (`Measurements · 6`). */
  count?: number;
};

type Props<T extends string> = {
  options: ReadonlyArray<Option<T>>;
  value: T;
  onChange: (value: T) => void;
  accessibilityLabel?: string;
};

/**
 * Segmented control used by the customer profile (Measurements / Jobs /
 * Details). 44px targets, label always visible.
 */
export function SegmentedTabs<T extends string>({ options, value, onChange, accessibilityLabel }: Props<T>) {
  return (
    <div
      role="tablist"
      aria-label={accessibilityLabel}
      style={{
        display: 'flex',
        flexDirection: 'row',
        gap: spacing.xs,
        padding: spacing.xs,
        borderRadius: radius.md,
        backgroundColor: colors.surfaceMuted,
        border: `1px solid ${colors.hairline}`,
      }}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={active}
            aria-label={option.count === undefined ? option.label : `${option.label}, ${option.count}`}
            onClick={() => onChange(option.value)}
            className={active ? undefined : 'dioks-row-btn'}
            style={{
              flex: 1,
              minHeight: layout.touchTarget,
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: spacing.xs,
              paddingLeft: spacing.xs,
              paddingRight: spacing.xs,
              borderRadius: radius.sm,
              backgroundColor: active ? colors.surface : 'transparent',
              border: active ? `1px solid ${colors.border}` : '1px solid transparent',
              ...(active ? shadows.e1 : undefined),
              transition: 'background-color 150ms ease, border-color 150ms ease, box-shadow 150ms ease',
              cursor: 'pointer',
            }}
          >
            <AppText
              variant="label"
              weight={active ? 'semiBold' : 'medium'}
              color={active ? colors.primary : colors.inkMuted}
              numberOfLines={1}
            >
              {option.label}
            </AppText>
            {option.count === undefined ? null : (
              <AppText variant="caption" tabular color={active ? colors.primary : colors.inkSubtle}>
                {option.count}
              </AppText>
            )}
          </button>
        );
      })}
    </div>
  );
}

